/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CHAPTERS } from './data/chapters';
import { EXPLORATIONS } from './data/explorations';
import { PHOTOGRAPHS } from './data/interests';
import type { ContactLink, ExperienceId } from './data/personal';
import { PROJECTS, type ProjectWorldId } from './data/projects';
import {
  hasScrollableAncestorForDelta,
  normalizeWheelDelta,
  shouldDriveExhibitionScroll,
} from './utils/scrollHelpers';
import { normalizeExperienceId } from './utils/experienceHelpers';
import { SKILL_CATEGORIES } from './data/skills';
import {
  readContactSoundPreference,
  saveContactSoundPreference,
  unlockContactAudio,
} from './utils/contactAudio';
import {
  chapterToProgress,
  clamp,
  clampChapterIndex,
  computeTurntablePlan,
  damp,
  normalizeExplorationIndex,
  progressToChapter,
} from './utils/exhibitionMath';
import {
  clampWorldMode,
  cycleProjectWorld,
  findComponentIndexById,
  normalizeProjectIndex,
  type WorldViewMode,
} from './utils/projectWorlds';
import { findSkillById, normalizeSkillCategoryIndex } from './utils/skillsHelpers';
import { Experience } from './components/Experience/Experience';
import { TopHeader } from './components/Interface/TopHeader';
import { ChapterInformation } from './components/Interface/ChapterInformation';
import { ChapterTimeline } from './components/Interface/ChapterTimeline';
import { HalftoneWipe } from './components/Interface/HalftoneWipe';
import { stepLightboxIndex } from './utils/interestsHelpers';
import { Analytics } from '@vercel/analytics/react';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const initialChapterRef = useRef<number | null>(null);
  if (initialChapterRef.current === null) {
    let parsedChapter = 0;
    try {
      const param = new URLSearchParams(window.location.search).get('chapter');
      if (param !== null) {
        const parsed = parseInt(param, 10);
        if (!Number.isNaN(parsed)) parsedChapter = clampChapterIndex(parsed, CHAPTERS.length);
      }
    } catch {
      // ignore invalid URL environments
    }
    initialChapterRef.current = parsedChapter;
  }
  const initialChapter = initialChapterRef.current;

  const initialExploration = (() => {
    if (initialChapter !== 4) return null;
    try {
      const param = new URLSearchParams(window.location.search).get('exhibit');
      if (param !== null) {
        return normalizeExplorationIndex(parseInt(param, 10), EXPLORATIONS.length);
      }
    } catch {
      // ignore
    }
    return null;
  })();

  const initialExperience = (() => {
    if (initialChapter !== 3) return null;
    try {
      const param = new URLSearchParams(window.location.search).get('exp');
      return normalizeExperienceId(param);
    } catch {
      // ignore
    }
    return null;
  })();

  const initialProjectParam = (() => {
    if (initialChapter !== 5) {
      return {
        proj: 0,
        entered: null as number | null,
        hotspot: null as number | null,
        mode: 'details' as WorldViewMode,
      };
    }
    try {
      const qs = new URLSearchParams(window.location.search);
      const wParam = qs.get('world');
      const mParam = qs.get('mode');
      const compParam = qs.get('comp');
      if (wParam !== null) {
        const w = normalizeProjectIndex(parseInt(wParam, 10), PROJECTS.length);
        const targetProj = w !== null ? PROJECTS[w] : null;
        const hotspot =
          targetProj && compParam
            ? findComponentIndexById(targetProj.components, compParam)
            : null;
        return {
          proj: w ?? 0,
          entered: w,
          hotspot,
          mode: clampWorldMode(mParam, 'details'),
        };
      }
    } catch {
      // ignore
    }
    return {
      proj: 0,
      entered: null as number | null,
      hotspot: null as number | null,
      mode: 'details' as WorldViewMode,
    };
  })();

  const initialSkillParam = (() => {
    if (initialChapter !== 2) return { cat: 0, skillId: null as string | null };
    try {
      const qs = new URLSearchParams(window.location.search);
      const skillParam = qs.get('skill');
      if (skillParam) {
        const found = findSkillById(skillParam, SKILL_CATEGORIES);
        if (found) return { cat: found.categoryIndex, skillId: found.skill.id };
      }
      const catParam = qs.get('cat');
      if (catParam !== null) {
        return {
          cat: normalizeSkillCategoryIndex(parseInt(catParam, 10), SKILL_CATEGORIES.length),
          skillId: null,
        };
      }
    } catch {
      // ignore
    }
    return { cat: 0, skillId: null as string | null };
  })();

  const [activeChapter, setActiveChapter] = useState(initialChapter);
  const [activeProject, setActiveProject] = useState(initialProjectParam.proj);
  const [enteredProject, setEnteredProject] = useState<number | null>(initialProjectParam.entered);
  const [activeHotspot, setActiveHotspot] = useState<number | null>(initialProjectParam.hotspot);
  const [worldMode, setWorldMode] = useState<WorldViewMode>(initialProjectParam.mode);
  const [activeExploration, setActiveExploration] = useState<number | null>(initialExploration);
  const [activeExperience, setActiveExperience] = useState<ExperienceId | null>(initialExperience);
  const [activeSkillCategory, setActiveSkillCategory] = useState<number>(initialSkillParam.cat);
  const [activeSkillId, setActiveSkillId] = useState<string | null>(initialSkillParam.skillId);
  const [hoveredContactId, setHoveredContactId] = useState<ContactLink['id'] | null>(null);
  const [contactSoundEnabled, setContactSoundEnabled] = useState<boolean>(() =>
    readContactSoundPreference()
  );
  const [sceneReady, setSceneReady] = useState(false);
  const [wipeCounter, setWipeCounter] = useState(0);
  const [hoveredPhotoId, setHoveredPhotoId] = useState<string | null>(null);
  const [focusedPhotoId, setFocusedPhotoId] = useState<string | null>(null);
  const focusedPhotoIdRef = useRef<string | null>(focusedPhotoId);
  focusedPhotoIdRef.current = focusedPhotoId;
  const inProjectWorldRef = useRef(activeChapter === 5 && enteredProject !== null);
  inProjectWorldRef.current = activeChapter === 5 && enteredProject !== null;

  const [reducedMotion, setReducedMotion] = useState(false);
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(chapterToProgress(initialChapter, CHAPTERS.length));
  const prevThemeRef = useRef(CHAPTERS[initialChapter].theme);
  const prevChapterRef = useRef(initialChapter);
  const [wipeDirection, setWipeDirection] = useState<1 | -1>(1);
  const [displayedTheme, setDisplayedTheme] = useState<'dark' | 'light'>(
    CHAPTERS[initialChapter].theme
  );
  const [pendingWipeTheme, setPendingWipeTheme] = useState<'dark' | 'light'>(
    CHAPTERS[initialChapter].theme
  );
  const pendingWipeThemeRef = useRef<'dark' | 'light'>(CHAPTERS[initialChapter].theme);
  const isProgrammaticScroll = useRef(false);
  const wheelTargetRef = useRef(0);
  const wheelActiveRef = useRef(false);
  const skipHistoryPushRef = useRef(false);

  const syncProgressBarDOM = useCallback((p: number) => {
    scrollProgressRef.current = p;
    const bar = progressBarRef.current;
    if (bar) {
      bar.style.transform = `scaleX(${Math.max(0.02, clamp(p, 0, 1))})`;
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  // Unlock Web Audio context silently on first user gesture so hover feedback stays warning-free
  useEffect(() => {
    const unlock = () => unlockContactAudio();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const handleToggleContactSound = useCallback(() => {
    unlockContactAudio();
    setContactSoundEnabled((prev) => {
      const next = !prev;
      saveContactSoundPreference(next);
      return next;
    });
  }, []);

  // Reset focused exploration, skill detail, contact hover, or entered project world when leaving its chapter
  useEffect(() => {
    if (activeChapter !== 2 && activeSkillId !== null) {
      setActiveSkillId(null);
    }
    if (activeChapter !== 3 && activeExperience !== null) {
      setActiveExperience(null);
    }
    if (activeChapter !== 4 && activeExploration !== null) {
      setActiveExploration(null);
    }
    if (activeChapter !== 5 && enteredProject !== null) {
      setEnteredProject(null);
      setActiveHotspot(null);
      setWorldMode('details');
    }
    if (activeChapter !== 6 && (focusedPhotoId !== null || hoveredPhotoId !== null)) {
      setFocusedPhotoId(null);
      setHoveredPhotoId(null);
    }
    if (activeChapter !== 7 && hoveredContactId !== null) {
      setHoveredContactId(null);
    }
  }, [
    activeChapter,
    activeExperience,
    activeExploration,
    enteredProject,
    activeSkillId,
    hoveredContactId,
    hoveredPhotoId,
    focusedPhotoId,
  ]);

  // Sync body attributes for accessibility & verification
  useEffect(() => {
    const cfg = CHAPTERS[activeChapter] || CHAPTERS[0];
    document.body.dataset.chapter = cfg.id;
    document.body.dataset.chapterIndex = String(activeChapter);
    document.body.dataset.theme = cfg.theme;

    const dir: 1 | -1 = activeChapter >= prevChapterRef.current ? 1 : -1;
    prevChapterRef.current = activeChapter;

    if (prevThemeRef.current !== cfg.theme) {
      prevThemeRef.current = cfg.theme;
      pendingWipeThemeRef.current = cfg.theme;
      setWipeDirection(dir);
      setPendingWipeTheme(cfg.theme);
      setWipeCounter((c) => c + 1);
      if (reducedMotion) {
        setDisplayedTheme(cfg.theme);
      }
    }
  }, [activeChapter, reducedMotion]);

  const handleWipeMidpoint = useCallback(() => {
    setDisplayedTheme(pendingWipeThemeRef.current);
  }, []);

  // Set up GSAP ScrollTrigger wired to virtual exhibition scroll track with zero 60Hz React re-renders
  useEffect(() => {
    const scroller = scrollerRef.current;
    const track = trackRef.current;
    if (!scroller || !track) return;

    const maxScroll = () => Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    const startScroll = chapterToProgress(initialChapter, CHAPTERS.length) * maxScroll();
    scroller.scrollTop = startScroll;
    wheelTargetRef.current = startScroll;
    syncProgressBarDOM(chapterToProgress(initialChapter, CHAPTERS.length));

    const trigger = ScrollTrigger.create({
      trigger: track,
      scroller,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        syncProgressBarDOM(self.progress);
        if (!isProgrammaticScroll.current) {
          const idx = progressToChapter(self.progress, CHAPTERS.length);
          setActiveChapter((prev) => (prev === idx ? prev : idx));
        }
      },
    });

    let rafId = 0;
    let prevTime = performance.now();

    const stepWheel = () => {
      if (!wheelActiveRef.current) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const current = scroller.scrollTop;
      const next = damp(current, wheelTargetRef.current, 8.5, dt);
      scroller.scrollTop = next;

      if (Math.abs(next - wheelTargetRef.current) < 0.75) {
        scroller.scrollTop = wheelTargetRef.current;
        wheelActiveRef.current = false;
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(stepWheel);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      const nestedPanelCanScroll = hasScrollableAncestorForDelta(e.target, e.deltaY, scroller);
      const shouldDrive = shouldDriveExhibitionScroll({
        ctrlOrMeta: e.ctrlKey || e.metaKey,
        lightboxOpen: false,
        inProjectWorld: inProjectWorldRef.current,
        nestedPanelCanScroll,
      });
      if (!shouldDrive) return;

      if (focusedPhotoIdRef.current !== null) {
        setFocusedPhotoId(null);
      }

      e.preventDefault();
      if (isProgrammaticScroll.current) {
        gsap.killTweensOf(scroller);
        isProgrammaticScroll.current = false;
      }
      const limit = maxScroll();
      const normalizedDelta = normalizeWheelDelta(e.deltaY, e.deltaMode, window.innerHeight);
      const scaledDelta = normalizedDelta * 1.15;

      if (reducedMotionRef.current) {
        const next = clamp(scroller.scrollTop + scaledDelta, 0, limit);
        scroller.scrollTop = next;
        wheelTargetRef.current = next;
        return;
      }

      if (!wheelActiveRef.current) {
        wheelTargetRef.current = scroller.scrollTop;
      }
      wheelTargetRef.current = clamp(wheelTargetRef.current + scaledDelta, 0, limit);
      if (!wheelActiveRef.current) {
        wheelActiveRef.current = true;
        prevTime = performance.now();
        rafId = requestAnimationFrame(stepWheel);
      }
    };

    const onResize = () => {
      const limit = maxScroll();
      wheelTargetRef.current = clamp(wheelTargetRef.current, 0, limit);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      trigger.kill();
      cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
    };
  }, [initialChapter, syncProgressBarDOM]);

  const goToChapter = useCallback(
    (index: number) => {
      const targetIdx = clampChapterIndex(index, CHAPTERS.length);
      const targetProgress = chapterToProgress(targetIdx, CHAPTERS.length);
      setActiveChapter(targetIdx);
      if (targetIdx !== 4) {
        setActiveExploration(null);
      }
      if (targetIdx !== 5) {
        setEnteredProject(null);
        setActiveHotspot(null);
        setWorldMode('details');
      }

      const scroller = scrollerRef.current;
      if (!scroller) {
        syncProgressBarDOM(targetProgress);
        return;
      }
      const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const dest = targetProgress * maxScroll;

      wheelActiveRef.current = false;
      wheelTargetRef.current = dest;
      isProgrammaticScroll.current = true;

      const plan = computeTurntablePlan(activeChapter, targetIdx);
      const scrollDuration = plan ? plan.durationSec : 1.2;

      if (reducedMotion) {
        scroller.scrollTop = dest;
        syncProgressBarDOM(targetProgress);
        isProgrammaticScroll.current = false;
      } else {
        gsap.killTweensOf(scroller);
        gsap.to(scroller, {
          scrollTop: dest,
          duration: scrollDuration,
          ease: 'power3.inOut',
          onUpdate: () => {
            const p = maxScroll > 0 ? scroller.scrollTop / maxScroll : 0;
            syncProgressBarDOM(p);
          },
          onComplete: () => {
            wheelTargetRef.current = dest;
            syncProgressBarDOM(targetProgress);
            isProgrammaticScroll.current = false;
          },
          onInterrupt: () => {
            wheelTargetRef.current = scroller.scrollTop;
            isProgrammaticScroll.current = false;
          },
        });
      }
    },
    [activeChapter, reducedMotion, syncProgressBarDOM]
  );

  // Keyboard chapter, exploration, project world & zoomed photograph navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (activeChapter === 2 && activeSkillId !== null) {
          e.preventDefault();
          setActiveSkillId(null);
          return;
        }
        if (activeChapter === 3 && activeExperience !== null) {
          e.preventDefault();
          setActiveExperience(null);
          return;
        }
        if (activeChapter === 4 && activeExploration !== null) {
          e.preventDefault();
          setActiveExploration(null);
          return;
        }
        if (activeChapter === 5 && enteredProject !== null) {
          e.preventDefault();
          if (activeHotspot !== null) {
            setActiveHotspot(null);
          } else {
            setEnteredProject(null);
            setWorldMode('details');
          }
          return;
        }
        if (activeChapter === 6 && focusedPhotoId !== null) {
          e.preventDefault();
          setFocusedPhotoId(null);
          return;
        }
      }
      if (activeChapter === 6 && focusedPhotoId !== null) {
        const idx = PHOTOGRAPHS.findIndex((p) => p.id === focusedPhotoId);
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          const next = stepLightboxIndex(idx, 1, PHOTOGRAPHS.length);
          if (next >= 0) setFocusedPhotoId(PHOTOGRAPHS[next].id);
          return;
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const prev = stepLightboxIndex(idx, -1, PHOTOGRAPHS.length);
          if (prev >= 0) setFocusedPhotoId(PHOTOGRAPHS[prev].id);
          return;
        }
      }
      if (activeChapter === 5 && enteredProject !== null) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          const next = cycleProjectWorld(enteredProject, 1, PROJECTS.length);
          setActiveProject(next);
          setEnteredProject(next);
          setActiveHotspot(null);
          return;
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const prev = cycleProjectWorld(enteredProject, -1, PROJECTS.length);
          setActiveProject(prev);
          setEnteredProject(prev);
          setActiveHotspot(null);
          return;
        }
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        goToChapter(activeChapter + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goToChapter(activeChapter - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeChapter,
    activeExperience,
    activeExploration,
    activeSkillId,
    enteredProject,
    activeHotspot,
    focusedPhotoId,
    goToChapter,
  ]);

  // Keep browser Back/Forward history synced with chapter changes cleanly
  useEffect(() => {
    const onPopState = () => {
      try {
        const param = new URLSearchParams(window.location.search).get('chapter');
        const nextIdx =
          param !== null && !Number.isNaN(parseInt(param, 10))
            ? clampChapterIndex(parseInt(param, 10), CHAPTERS.length)
            : 0;
        if (nextIdx !== activeChapter) {
          skipHistoryPushRef.current = true;
          goToChapter(nextIdx);
        }
      } catch {
        // ignore invalid URL environments
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activeChapter, goToChapter]);

  useEffect(() => {
    if (skipHistoryPushRef.current) {
      skipHistoryPushRef.current = false;
      return;
    }
    try {
      const url = new URL(window.location.href);
      const currentParam = url.searchParams.get('chapter');
      const targetStr = String(activeChapter);
      if (currentParam !== targetStr && !(activeChapter === 0 && currentParam === null)) {
        url.searchParams.set('chapter', targetStr);
        if (activeChapter !== 5) {
          url.searchParams.delete('world');
          url.searchParams.delete('comp');
          url.searchParams.delete('mode');
        }
        if (activeChapter !== 4) url.searchParams.delete('exhibit');
        if (activeChapter !== 3) url.searchParams.delete('exp');
        if (activeChapter !== 2) {
          url.searchParams.delete('skill');
          url.searchParams.delete('cat');
        }
        window.history.pushState(null, '', url.toString());
      }
    } catch {
      // ignore sandboxed history environments
    }
  }, [activeChapter]);

  const handleReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleSelectExploration = useCallback((idx: number | null) => {
    setActiveExploration(normalizeExplorationIndex(idx, EXPLORATIONS.length));
  }, []);

  const handleSelectSkillCategory = useCallback((idx: number) => {
    setActiveSkillCategory(normalizeSkillCategoryIndex(idx, SKILL_CATEGORIES.length));
    setActiveSkillId(null);
  }, []);

  const handleJumpToProject = useCallback(
    (projectId: ProjectWorldId) => {
      const idx = PROJECTS.findIndex((p) => p.id === projectId);
      if (idx === -1) return;
      setActiveProject(idx);
      setEnteredProject(idx);
      setActiveHotspot(null);
      setWorldMode('details');
      goToChapter(5);
    },
    [goToChapter]
  );

  const handleEnterProject = useCallback((idx: number | null, mode?: WorldViewMode) => {
    const normalized = normalizeProjectIndex(idx, PROJECTS.length);
    if (normalized !== null) {
      setActiveProject(normalized);
      setEnteredProject(normalized);
      setActiveHotspot(null);
      setWorldMode(mode ?? 'details');
    } else {
      setEnteredProject(null);
      setActiveHotspot(null);
      setWorldMode('details');
    }
  }, []);

  const handleSelectHotspot = useCallback(
    (idx: number | null) => {
      if (idx === null || enteredProject === null) {
        setActiveHotspot(null);
        return;
      }
      const proj = PROJECTS[enteredProject];
      if (!proj || idx < 0 || idx >= proj.components.length) {
        setActiveHotspot(null);
        return;
      }
      setActiveHotspot(idx);
      setWorldMode('details');
    },
    [enteredProject]
  );

  const activeWorldAtmosphere =
    activeChapter === 5 && enteredProject !== null
      ? PROJECTS[enteredProject]?.atmosphere.theme
      : null;
  const isDark = activeWorldAtmosphere ? activeWorldAtmosphere === 'dark' : displayedTheme === 'dark';

  return (
    <main
      className={`relative h-screen w-screen overflow-hidden transition-colors duration-300 ${
        isDark ? 'bg-[#080808] text-[#F5F5F5]' : 'bg-[#F1F1EF] text-[#101010]'
      }`}
    >
      {/* Persistent 3D WebGL exhibition hall */}
      <Experience
        activeChapter={activeChapter}
        activeProject={activeProject}
        enteredProject={enteredProject}
        activeHotspot={activeHotspot}
        activeExperience={activeExperience}
        activeExploration={activeExploration}
        activeSkillCategory={activeSkillCategory}
        hoveredPhotoId={hoveredPhotoId}
        focusedPhotoId={focusedPhotoId}
        hoveredContactId={hoveredContactId}
        contactSoundEnabled={contactSoundEnabled}
        onHoverContact={setHoveredContactId}
        onHoverPhoto={setHoveredPhotoId}
        onSelectPhoto={setFocusedPhotoId}
        onSelectExperience={setActiveExperience}
        onSelectSkillCategory={handleSelectSkillCategory}
        onSelectExploration={handleSelectExploration}
        onEnterProject={(idx) => handleEnterProject(idx)}
        onSelectHotspot={handleSelectHotspot}
        scrollProgressRef={scrollProgressRef}
        onReady={handleReady}
        reducedMotion={reducedMotion}
      />

      {/* Transparent GSAP ScrollTrigger track driving wheel & touch scroll cleanly (disabled only when exploring inside a project world) */}
      <div
        ref={scrollerRef}
        className={`no-scrollbar fixed inset-0 z-10 overflow-y-auto overscroll-none ${
          activeChapter === 5 && enteredProject !== null ? 'pointer-events-none' : ''
        }`}
        aria-label="Exhibition scroll corridor"
      >
        <div ref={trackRef} className="h-[400vh] w-full" />
      </div>

      {/* Variable-radius diagonal halftone transition sweep on dark/light flips */}
      <HalftoneWipe
        triggerKey={`${wipeCounter}-${pendingWipeTheme}`}
        targetTheme={pendingWipeTheme}
        direction={wipeDirection}
        reducedMotion={reducedMotion}
        onMidpoint={handleWipeMidpoint}
      />

      {/* Editorial top navigation bar */}
      <TopHeader isDark={isDark} onGoToChapter={goToChapter} />

      {/* Chapter editorial flanking information */}
      <ChapterInformation
        activeChapter={activeChapter}
        activeProject={activeProject}
        enteredProject={enteredProject}
        activeHotspot={activeHotspot}
        worldMode={worldMode}
        activeExperience={activeExperience}
        activeExploration={activeExploration}
        activeSkillCategory={activeSkillCategory}
        activeSkillId={activeSkillId}
        hoveredPhotoId={hoveredPhotoId}
        focusedPhotoId={focusedPhotoId}
        hoveredContactId={hoveredContactId}
        contactSoundEnabled={contactSoundEnabled}
        isDark={isDark}
        onSelectProject={setActiveProject}
        onEnterProject={handleEnterProject}
        onSelectHotspot={handleSelectHotspot}
        onChangeWorldMode={setWorldMode}
        onSelectExperience={setActiveExperience}
        onSelectExploration={handleSelectExploration}
        onSelectSkillCategory={handleSelectSkillCategory}
        onSelectSkillId={setActiveSkillId}
        onHoverPhoto={setHoveredPhotoId}
        onSelectPhoto={setFocusedPhotoId}
        onHoverContact={setHoveredContactId}
        onToggleContactSound={handleToggleContactSound}
        onJumpToProject={handleJumpToProject}
        onGoToChapter={goToChapter}
      />

      {/* Persistent bottom exhibition timeline */}
      <ChapterTimeline
        activeChapter={activeChapter}
        isDark={isDark}
        progressBarRef={progressBarRef}
        onSelectChapter={goToChapter}
      />

      {/* Brief fade-out opening veil while WebGL initializes */}
      <div
        aria-hidden={sceneReady}
        className={`pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080808] text-[#F5F5F5] transition-opacity duration-500 ${
          sceneReady ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <p className="font-display text-3xl tracking-wider">ABHISHEK YADAV</p>
        <p className="mt-2 font-mono-tech text-[11px] tracking-[0.2em] text-[#999999]">
          ENTERING EXHIBITION
        </p>
      </div>
      <Analytics />
    </main>
  );
}
