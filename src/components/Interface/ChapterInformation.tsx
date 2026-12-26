import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  FileDown,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CHAPTERS } from '../../data/chapters';
import { EXPLORATIONS } from '../../data/explorations';
import {
  type ContactLink,
  type ExperienceId,
  PERSONAL,
  RESUME_URL,
} from '../../data/personal';
import { PROJECTS, type ProjectWorldId } from '../../data/projects';
import { INTEREST_SECTIONS, PHOTOGRAPHS } from '../../data/interests';
import { stepLightboxIndex } from '../../utils/interestsHelpers';
import { PROFICIENCY_META, SKILL_CATEGORIES, type ProficiencyLevel } from '../../data/skills';
import { playContactClickSound, playContactHoverSound } from '../../utils/contactAudio';
import { resolveExperienceSelection } from '../../utils/experienceHelpers';
import { ContactLogo } from './ContactLogo';
import {
  computeGlobalProficiencyCounts,
  computeProficiencyCounts,
  findSkillById,
} from '../../utils/skillsHelpers';
import {
  cycleComponentIndex,
  cycleProjectWorld,
  resolveComponentSelection,
  type WorldViewMode,
} from '../../utils/projectWorlds';

interface ChapterInformationProps {
  activeChapter: number;
  activeProject: number;
  enteredProject: number | null;
  activeHotspot: number | null;
  worldMode: WorldViewMode;
  activeExperience: ExperienceId | null;
  activeExploration: number | null;
  activeSkillCategory: number;
  activeSkillId: string | null;
  hoveredPhotoId: string | null;
  focusedPhotoId: string | null;
  hoveredContactId: ContactLink['id'] | null;
  contactSoundEnabled: boolean;
  isDark: boolean;
  onSelectProject: (index: number) => void;
  onEnterProject: (index: number | null, mode?: WorldViewMode) => void;
  onSelectHotspot: (index: number | null) => void;
  onChangeWorldMode: (mode: WorldViewMode) => void;
  onSelectExperience: (id: ExperienceId | null) => void;
  onSelectExploration: (index: number | null) => void;
  onSelectSkillCategory: (index: number) => void;
  onSelectSkillId: (skillId: string | null) => void;
  onHoverPhoto: (id: string | null) => void;
  onSelectPhoto: (id: string | null) => void;
  onHoverContact: (id: ContactLink['id'] | null) => void;
  onToggleContactSound: () => void;
  onJumpToProject: (projectId: ProjectWorldId) => void;
  onGoToChapter: (index: number) => void;
}

export function ChapterInformation({
  activeChapter,
  activeProject,
  enteredProject,
  activeHotspot,
  worldMode,
  activeExperience,
  activeExploration,
  activeSkillCategory,
  activeSkillId,
  hoveredPhotoId,
  focusedPhotoId,
  hoveredContactId,
  contactSoundEnabled,
  isDark,
  onSelectProject,
  onEnterProject,
  onSelectHotspot,
  onChangeWorldMode,
  onSelectExperience,
  onSelectExploration,
  onSelectSkillCategory,
  onSelectSkillId,
  onHoverPhoto,
  onSelectPhoto,
  onHoverContact,
  onToggleContactSound,
  onJumpToProject,
  onGoToChapter,
}: ChapterInformationProps) {
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const mobileSkillStripRef = useRef<HTMLDivElement | null>(null);
  const contactRowRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const contactIconRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const contactLabelRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const contactValueRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const contactArrowRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const contactLineRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  useEffect(() => {
    setMobileSheetOpen(false);
  }, [activeChapter, enteredProject]);

  useEffect(() => {
    if (activeChapter !== 2) return;
    const strip = mobileSkillStripRef.current;
    if (!strip) return;
    const activeTab = strip.querySelector<HTMLElement>('[aria-selected="true"]');
    activeTab?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeChapter, activeSkillCategory]);

  // Smooth GSAP hover scale & glow for Direct Channels (synchronized with floating 3D contact links)
  useEffect(() => {
    if (activeChapter !== 7) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const enterDur = prefersReduced ? 0 : 0.34;
    const exitDur = prefersReduced ? 0 : 0.26;
    const idleInk = isDark ? '#F5F5F5' : '#101010';
    const idleMuted = isDark ? '#B2B2AE' : '#4B4B47';
    const idleBorder = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)';
    const pulseTweens: gsap.core.Tween[] = [];

    PERSONAL.contactLinks.forEach((link) => {
      const row = contactRowRefs.current[link.id];
      const iconBox = contactIconRefs.current[link.id];
      const label = contactLabelRefs.current[link.id];
      const value = contactValueRefs.current[link.id];
      const arrow = contactArrowRefs.current[link.id];
      const line = contactLineRefs.current[link.id];
      const isActive = hoveredContactId === link.id;

      [row, iconBox, label, value, arrow, line].forEach((el) => {
        if (el) gsap.killTweensOf(el);
      });

      if (isActive) {
        if (row) {
          gsap.to(row, {
            scale: prefersReduced ? 1 : 1.02,
            x: 0,
            transformOrigin: 'center center',
            duration: enterDur,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        }
        if (iconBox) {
          gsap.to(iconBox, {
            scale: prefersReduced ? 1 : 1.16,
            borderColor: '#E47A35',
            backgroundColor: 'rgba(228, 122, 53, 0.16)',
            color: '#E47A35',
            boxShadow:
              '0 0 20px rgba(228, 122, 53, 0.6), inset 0 0 10px rgba(228, 122, 53, 0.2)',
            filter: 'drop-shadow(0 0 8px rgba(228, 122, 53, 0.52))',
            duration: enterDur,
            ease: 'back.out(2)',
            overwrite: 'auto',
          });
          if (!prefersReduced) {
            pulseTweens.push(
              gsap.to(iconBox, {
                boxShadow:
                  '0 0 28px rgba(228, 122, 53, 0.8), inset 0 0 12px rgba(228, 122, 53, 0.28)',
                duration: 1.05,
                delay: 0.34,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
              })
            );
          }
        }
        if (label) {
          gsap.to(label, {
            color: '#E47A35',
            textShadow: '0 0 14px rgba(228, 122, 53, 0.55)',
            duration: enterDur * 0.85,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }
        if (value) {
          gsap.to(value, {
            color: '#E47A35',
            textShadow: '0 0 10px rgba(228, 122, 53, 0.38)',
            duration: enterDur * 0.85,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }
        if (arrow) {
          gsap.to(arrow, {
            width: 14,
            marginLeft: 6,
            opacity: 1,
            x: 0,
            y: 0,
            duration: enterDur * 0.8,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }
        if (line) {
          gsap.to(line, {
            scaleX: 1,
            boxShadow: '0 0 14px rgba(228, 122, 53, 0.82)',
            duration: enterDur,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        }
      } else {
        if (row) {
          gsap.to(row, {
            scale: 1,
            x: 0,
            transformOrigin: 'center center',
            duration: exitDur,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }
        if (iconBox) {
          gsap.to(iconBox, {
            scale: 1,
            borderColor: idleBorder,
            backgroundColor: 'rgba(228, 122, 53, 0)',
            color: idleInk,
            boxShadow:
              '0 0 0px rgba(228, 122, 53, 0), inset 0 0 0px rgba(228, 122, 53, 0)',
            filter: 'drop-shadow(0 0 0px rgba(228, 122, 53, 0))',
            duration: exitDur,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }
        if (label) {
          gsap.to(label, {
            color: idleInk,
            textShadow: '0 0 0px rgba(228, 122, 53, 0)',
            duration: exitDur,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }
        if (value) {
          gsap.to(value, {
            color: idleMuted,
            textShadow: '0 0 0px rgba(228, 122, 53, 0)',
            duration: exitDur,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }
        if (arrow) {
          gsap.to(arrow, {
            width: 0,
            marginLeft: 0,
            opacity: 0,
            x: -4,
            y: 2,
            duration: exitDur * 0.85,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }
        if (line) {
          gsap.to(line, {
            scaleX: 0,
            boxShadow: '0 0 0px rgba(228, 122, 53, 0)',
            duration: exitDur,
            ease: 'power2.inOut',
            overwrite: 'auto',
          });
        }
      }
    });

    return () => {
      pulseTweens.forEach((t) => t.kill());
      PERSONAL.contactLinks.forEach((link) => {
        [
          contactRowRefs.current[link.id],
          contactIconRefs.current[link.id],
          contactLabelRefs.current[link.id],
          contactValueRefs.current[link.id],
          contactArrowRefs.current[link.id],
          contactLineRefs.current[link.id],
        ].forEach((el) => {
          if (el) gsap.killTweensOf(el);
        });
      });
    };
  }, [activeChapter, hoveredContactId, isDark]);

  const chapter = CHAPTERS[activeChapter] || CHAPTERS[0];
  const inProjectWorld = activeChapter === 5 && enteredProject !== null;
  const project = PROJECTS[inProjectWorld ? enteredProject! : activeProject] || PROJECTS[0];
  const componentSel = resolveComponentSelection(
    project.components,
    inProjectWorld ? activeHotspot : null
  );
  const activeComponent = componentSel.component;
  const activeSpot =
    inProjectWorld && componentSel.index !== null
      ? project.hotspots[componentSel.index] ?? null
      : null;
  const selectedExperience = resolveExperienceSelection(PERSONAL.experiences, activeExperience);
  const exploration = activeExploration !== null ? EXPLORATIONS[activeExploration] : null;
  const skillCategory = SKILL_CATEGORIES[activeSkillCategory] || SKILL_CATEGORIES[0];
  const inspectedSkill = activeSkillId ? findSkillById(activeSkillId, SKILL_CATEGORIES) : null;
  const globalSkillCounts = computeGlobalProficiencyCounts(SKILL_CATEGORIES);

  const levelBadgeClass = (level: ProficiencyLevel) =>
    level === 'Hands-on'
      ? 'border-[#E47A35]/70 text-[#E47A35]'
      : level === 'Working Knowledge'
      ? 'border-white/30 text-[#E5E5E0]'
      : 'border-white/18 text-[#9E9E98]';

  const primaryText = isDark ? 'text-[#F5F5F5]' : 'text-[#101010]';
  const secondaryText = isDark ? 'text-[#B2B2AE]' : 'text-[#4B4B47]';
  const hairline = isDark ? 'border-white/18' : 'border-black/18';
  const tabIdle = isDark
    ? 'border-white/14 text-[#A0A09B] hover:border-white/40 hover:text-[#F5F5F5]'
    : 'border-black/14 text-[#555551] hover:border-black/40 hover:text-[#101010]';
  const tabActive = isDark
    ? 'border-[#E47A35] text-[#F5F5F5]'
    : 'border-[#E47A35] text-[#101010]';
  const solidSurface = isDark
    ? 'bg-[#0C0C0C] border-white/18 text-[#F5F5F5]'
    : 'bg-[#F5F5F3] border-black/18 text-[#101010]';
  const badgeBorder = isDark
    ? 'border-white/25 text-[#E8E8E3]'
    : 'border-black/25 text-[#1C1C1A]';
  const ctaPrimary =
    'inline-flex items-center justify-center gap-1.5 bg-[#E47A35] px-4 py-2.5 font-mono-tech text-[11px] font-medium uppercase tracking-[0.1em] text-[#080808] transition-colors hover:bg-[#ef8b49]';
  const ctaSecondary = isDark
    ? 'inline-flex items-center justify-center gap-1.5 border border-white/30 px-4 py-2.5 font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#F5F5F5] transition-colors hover:border-[#E47A35] hover:text-[#E47A35]'
    : 'inline-flex items-center justify-center gap-1.5 border border-black/30 px-4 py-2.5 font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#101010] transition-colors hover:border-[#E47A35] hover:text-[#E47A35]';

  const renderRightContent = (isCompact = false) => {
    switch (activeChapter) {
      case 0:
        return (
          <div className={`border-t pt-3.5 space-y-3 ${hairline}`}>
            <p className={`font-mono-tech text-[11px] uppercase tracking-[0.12em] ${secondaryText}`}>
              PROFILE INDEX
            </p>
            <ul className="space-y-2 font-mono-tech text-[11.5px] leading-snug tracking-[0.05em]">
              {PERSONAL.introFacts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
            <p className={`border-t pt-3 text-[12.5px] leading-relaxed ${hairline} ${secondaryText}`}>
              {PERSONAL.institution} · {PERSONAL.expectedGraduation}
            </p>
          </div>
        );

      case 1:
        return (
          <div className={`border-t pt-3.5 space-y-5 ${hairline}`}>
            <div>
              <p className={`mb-2.5 font-mono-tech text-[11px] uppercase tracking-[0.12em] ${secondaryText}`}>
                FOCUS AREAS
              </p>
              <ul className="space-y-2 text-[13px] md:text-[13.5px] leading-relaxed">
                {PERSONAL.interests.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1 w-1 shrink-0 bg-[#E47A35]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`border-t pt-3.5 ${hairline}`}>
              <p className={`mb-2.5 font-mono-tech text-[11px] uppercase tracking-[0.12em] ${secondaryText}`}>
                ACHIEVEMENTS & CERTIFICATIONS
              </p>
              <ul className="space-y-2 text-[13px] leading-relaxed">
                {PERSONAL.achievements.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1 w-1 shrink-0 bg-[#E47A35]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );

      case 2: {
        // Level 2: Individual Skill Inspection
        if (inspectedSkill && inspectedSkill.categoryIndex === activeSkillCategory) {
          const sk = inspectedSkill.skill;
          const relatedProjects = (sk.projects ?? [])
            .map((pid) => PROJECTS.find((p) => p.id === pid))
            .filter((p): p is NonNullable<typeof p> => Boolean(p));

          return (
            <div className={`border-t pt-3 space-y-3.5 ${hairline}`}>
              <button
                type="button"
                onClick={() => onSelectSkillId(null)}
                className={`inline-flex items-center gap-1 font-mono-tech text-[10.5px] uppercase tracking-[0.08em] transition-colors hover:text-[#E47A35] ${secondaryText}`}
              >
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                <span>{skillCategory.shortLabel}</span>
              </button>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-secondary text-[19px] font-semibold leading-tight text-[#F5F5F5]">
                    {sk.name}
                  </h2>
                  <span
                    className={`border px-2 py-0.5 font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${levelBadgeClass(sk.level)}`}
                  >
                    {sk.level}
                  </span>
                </div>
                <p className={`font-mono-tech text-[10px] leading-snug ${secondaryText}`}>
                  {PROFICIENCY_META[sk.level].description}
                </p>
              </div>

              <div className={`border-t pt-3 space-y-1.5 ${hairline}`}>
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#E47A35]">
                  Usage & Context
                </p>
                <p className="text-[13px] leading-[1.6] text-[#ECECE8]">{sk.usage}</p>
                {sk.contextNote && (
                  <p className={`pt-0.5 font-mono-tech text-[10.5px] ${secondaryText}`}>
                    Context: {sk.contextNote}
                  </p>
                )}
              </div>

              {relatedProjects.length > 0 && (
                <div className={`border-t pt-3 space-y-2 ${hairline}`}>
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#E47A35]">
                    Related Projects
                  </p>
                  <ul className="space-y-1.5">
                    {relatedProjects.map((proj) => (
                      <li key={proj.id}>
                        <button
                          type="button"
                          onClick={() => onJumpToProject(proj.id)}
                          className="flex w-full items-center justify-between gap-2 border border-white/15 px-2.5 py-2 text-left transition-colors hover:border-[#E47A35] hover:text-[#E47A35]"
                        >
                          <div>
                            <p className="font-secondary text-[12.5px] font-medium text-[#F5F5F5]">
                              {proj.title}
                            </p>
                            <p className={`font-mono-tech text-[9.5px] ${secondaryText}`}>
                              {proj.status}
                            </p>
                          </div>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#E47A35]" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        }

        // Level 1: Category Overview
        const counts = computeProficiencyCounts(skillCategory.items);
        const total = Math.max(1, counts.total);
        return (
          <div className={`border-t pt-3 space-y-3 ${hairline}`}>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.12em] text-[#E47A35]">
                CAT {skillCategory.index} / {SKILL_CATEGORIES.length}
              </p>
              <span className={`font-mono-tech text-[10px] ${secondaryText}`}>
                {counts.total} SKILLS
              </span>
            </div>
            <div>
              <h2 className="font-secondary text-[18px] font-semibold leading-tight text-[#F5F5F5]">
                {skillCategory.name}
              </h2>
              <p className={`mt-1.5 text-[12.5px] leading-[1.52] ${secondaryText}`}>
                {skillCategory.description}
              </p>
            </div>

            {/* Honest proportional count strip (no percentage scores) */}
            <div className="space-y-1.5 pt-0.5">
              <div className="flex h-1.5 w-full overflow-hidden bg-white/10" aria-hidden="true">
                {counts.handsOn > 0 && (
                  <span
                    className="h-full bg-[#E47A35]"
                    style={{ width: `${(counts.handsOn / total) * 100}%` }}
                  />
                )}
                {counts.working > 0 && (
                  <span
                    className="h-full bg-[#D8D8D2]"
                    style={{ width: `${(counts.working / total) * 100}%` }}
                  />
                )}
                {counts.exposure > 0 && (
                  <span
                    className="h-full bg-[#5F5F5B]"
                    style={{ width: `${(counts.exposure / total) * 100}%` }}
                  />
                )}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono-tech text-[9.5px] uppercase tracking-[0.06em]">
                <span className="text-[#E47A35]">Hands-on {counts.handsOn}</span>
                <span className="text-[#D8D8D2]">Working {counts.working}</span>
                <span className="text-[#9E9E98]">Exposure {counts.exposure}</span>
              </div>
            </div>

            <div className={`border-t pt-2.5 ${hairline}`}>
              <p className={`mb-2 font-mono-tech text-[9.5px] uppercase tracking-[0.1em] ${secondaryText}`}>
                Select any technology to inspect
              </p>
              <ul className="space-y-1">
                {skillCategory.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectSkillId(item.id)}
                      className="flex w-full items-center justify-between gap-2 border-b border-white/10 py-1.5 text-left transition-colors hover:border-[#E47A35]"
                    >
                      <span className="font-secondary text-[12.5px] text-[#F2F2EE]">
                        {item.name}
                      </span>
                      <span
                        className={`shrink-0 font-mono-tech text-[9px] uppercase tracking-[0.06em] ${
                          item.level === 'Hands-on'
                            ? 'text-[#E47A35]'
                            : item.level === 'Working Knowledge'
                            ? 'text-[#D4D4CE]'
                            : 'text-[#8C8C86]'
                        }`}
                      >
                        {PROFICIENCY_META[item.level].short}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      }

      case 3: {
        if (!selectedExperience) {
          return (
            <div className="space-y-4">
              <div className={`border-b pb-3 ${hairline}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.12em] text-[#E47A35]">
                    {PERSONAL.experienceOverview.countLabel}
                  </p>
                  <span className={`font-mono-tech text-[10.5px] uppercase tracking-[0.08em] ${secondaryText}`}>
                    {PERSONAL.experienceOverview.company}
                  </span>
                </div>
                <p className="mt-2 font-secondary text-[16px] font-semibold leading-snug text-[#101010]">
                  {PERSONAL.experienceOverview.headline}
                </p>
                <p className={`mt-1.5 text-[13px] leading-[1.58] ${secondaryText}`}>
                  {PERSONAL.experienceOverview.summary}
                </p>
                <p className="mt-2 border-l-2 border-[#E47A35] pl-2.5 font-mono-tech text-[10.5px] leading-snug text-[#3D3D39]">
                  {PERSONAL.experienceOverview.clarification}
                </p>
              </div>

              <div className="space-y-3">
                {PERSONAL.experiences.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onSelectExperience(exp.id)}
                    className="group block w-full border border-black/15 bg-white/80 p-3.5 text-left transition-all duration-200 hover:border-[#E47A35] hover:bg-white"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <span className="font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#E47A35]">
                        EXPERIENCE {exp.index} · {exp.company}
                      </span>
                      <span className="whitespace-nowrap font-mono-tech text-[10.5px] text-[#4B4B47]">
                        {exp.duration}
                      </span>
                    </div>
                    <p className="mt-1 font-secondary text-[15px] font-semibold text-[#101010]">
                      {exp.role} — {exp.navDomainLabel}
                    </p>
                    <p className="mt-1 text-[12.5px] leading-[1.52] text-[#4B4B47]">
                      {exp.intro}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-black/10 pt-2">
                      <span className="font-mono-tech text-[10px] uppercase tracking-[0.06em] text-[#555551]">
                        {exp.responsibilities.length} responsibilities · {exp.technologies.length} focus areas
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#E47A35] transition-transform group-hover:translate-x-0.5">
                        <span>Inspect</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        }

        const otherExp =
          PERSONAL.experiences.find((e) => e.id !== selectedExperience.id) ?? PERSONAL.experiences[0];

        return (
          <div className="space-y-4">
            <div className={`border-b pb-3 ${hairline}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.12em] text-[#E47A35]">
                  EXPERIENCE {selectedExperience.index} — {selectedExperience.company}
                </span>
                <span className="border border-[#E47A35]/70 bg-[#E47A35]/12 px-2 py-0.5 font-mono-tech text-[10.5px] font-medium text-[#101010]">
                  {selectedExperience.duration}
                </span>
              </div>
              <h2 className="mt-2 font-secondary text-[19px] font-semibold leading-tight text-[#101010]">
                {selectedExperience.role} · {selectedExperience.navDomainLabel}
              </h2>
              <p className="mt-1 font-mono-tech text-[11px] uppercase tracking-[0.06em] text-[#4B4B47]">
                {selectedExperience.domain}
              </p>
            </div>

            <div>
              <p className="mb-2.5 font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#4B4B47]">
                Responsibilities & Technical Contributions
              </p>
              <ul className="space-y-2.5 text-[13.5px] leading-[1.58] text-[#141412]">
                {selectedExperience.responsibilities.map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span className="mt-[9px] h-1.5 w-1.5 shrink-0 bg-[#E47A35]" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={`border-t pt-3 ${hairline}`}>
              <p className="mb-2 font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#4B4B47]">
                Technologies & Evaluation Methods
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedExperience.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="border border-black/18 bg-white/85 px-2.5 py-1 font-mono-tech text-[11px] font-medium text-[#161614]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className={`flex flex-wrap items-center justify-between gap-2 border-t pt-3 ${hairline}`}>
              <button
                type="button"
                onClick={() => onSelectExperience(null)}
                className="inline-flex items-center gap-1 font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[#4B4B47] transition-colors hover:text-[#E47A35]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Overview</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectExperience(otherExp.id)}
                className="inline-flex items-center gap-1.5 border border-black/22 bg-white px-3 py-1.5 font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#101010] transition-colors hover:border-[#E47A35] hover:text-[#E47A35]"
              >
                <span>{otherExp.year} — {otherExp.navDomainLabel}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        );
      }

      case 4:
        if (!exploration) {
          return (
            <div className={`border-t pt-3.5 space-y-3.5 ${hairline}`}>
              <p className={`font-mono-tech text-[11px] uppercase tracking-[0.12em] ${secondaryText}`}>
                RESEARCH EXHIBITION — 06 INSTALLATIONS
              </p>
              <p className={`text-[13px] leading-[1.6] ${secondaryText}`}>
                Select any installation on the stage or from the index to move closer and inspect what I explore, study, and test.
              </p>
              <ul className="space-y-1.5 pt-0.5">
                {EXPLORATIONS.map((ex, idx) => (
                  <li key={ex.id}>
                    <button
                      type="button"
                      onClick={() => onSelectExploration(idx)}
                      className={`flex w-full items-baseline justify-between gap-2 border-b py-1.5 text-left transition-colors ${tabIdle}`}
                    >
                      <span className="font-secondary text-[13px] font-medium">
                        <span className="font-mono-tech mr-2 text-[10.5px] text-[#E47A35]">
                          {ex.index}
                        </span>
                        {ex.title}
                      </span>
                      <span className={`shrink-0 font-mono-tech text-[9.5px] uppercase tracking-[0.06em] ${secondaryText}`}>
                        {ex.stage}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        }
        return (
          <div className={`border-t pt-3.5 space-y-3 ${hairline}`}>
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#E47A35]">
                EXHIBIT {exploration.index}
              </p>
              <span className={`border px-2 py-0.5 font-mono-tech text-[10px] uppercase tracking-[0.08em] ${badgeBorder}`}>
                {exploration.stage}
              </span>
            </div>
            <div>
              <h2 className="font-secondary text-xl font-semibold leading-tight">
                {exploration.title}
              </h2>
              <p className={`mt-1.5 text-[13px] leading-[1.58] ${secondaryText}`}>
                {exploration.shortIntro}
              </p>
            </div>
            {exploration.screenshotPath && (
              <div className="overflow-hidden border border-white/15">
                <img
                  src={exploration.screenshotPath}
                  alt={exploration.title}
                  className="h-32 w-full object-cover"
                />
              </div>
            )}
            <div className="space-y-1.5 pt-0.5">
              <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.1em] text-[#E47A35]">
                What I explored
              </p>
              <ul className="space-y-1.5 text-[12.5px] leading-snug">
                {exploration.explored.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 bg-[#E47A35]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-1">
              <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.1em] text-[#E47A35]">
                Findings & notes
              </p>
              <p className={`text-[12.5px] leading-[1.55] ${secondaryText}`}>
                {exploration.findings}
              </p>
            </div>
            <p className={`border-t pt-2.5 font-mono-tech text-[11px] ${hairline} ${secondaryText}`}>
              {exploration.technologies.join(' · ')}
            </p>
            {exploration.links && exploration.links.length > 0 && (
              <div className="flex flex-wrap gap-3 font-mono-tech text-[11px]">
                {exploration.links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#E47A35]"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => onSelectExploration(null)}
              className={`mt-1 inline-flex items-center gap-1.5 border-b pb-0.5 font-mono-tech text-[11px] transition-colors hover:border-[#E47A35] hover:text-[#E47A35] ${hairline}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Exhibition</span>
            </button>
          </div>
        );

      case 5: {
        // STATE 2: COMPONENT INSPECTION (only when stepped inside a world and a component is selected)
        if (inProjectWorld && componentSel.mode === 'component' && activeComponent && componentSel.index !== null) {
          const prevCompIdx = cycleComponentIndex(componentSel.index, -1, project.components.length);
          const nextCompIdx = cycleComponentIndex(componentSel.index, 1, project.components.length);
          return (
            <div className={`border-t pt-3 space-y-3 ${hairline}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.1em] text-[#E47A35]">
                  COMPONENT {activeComponent.index} / {activeComponent.category}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectHotspot(null)}
                  className={`inline-flex shrink-0 items-center gap-1 border-b pb-0.5 font-mono-tech text-[10px] uppercase tracking-[0.06em] transition-colors hover:border-[#E47A35] hover:text-[#E47A35] ${hairline}`}
                >
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  <span>Overview</span>
                </button>
              </div>

              <div>
                <h2 className="font-secondary text-[19px] font-semibold leading-tight">
                  {activeComponent.name}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className={`border px-2 py-0.5 font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${badgeBorder}`}>
                    {activeComponent.implementationStatus}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-[12.5px] leading-[1.52]">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.08em] text-[#E47A35]">
                    Purpose:{' '}
                  </span>
                  <span>{activeComponent.purpose}</span>
                </div>
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.08em] text-[#E47A35]">
                    What it does:{' '}
                  </span>
                  <span className={secondaryText}>{activeComponent.description}</span>
                </div>
              </div>

              <details open className={`border-t pt-2.5 ${hairline}`}>
                <summary className="cursor-pointer select-none font-mono-tech text-[10px] uppercase tracking-[0.1em] text-[#E47A35]">
                  Technical Breakdown
                </summary>
                <div className="mt-2.5 space-y-2.5 text-[12px] leading-[1.5]">
                  <div>
                    <p className={`font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${secondaryText}`}>
                      How it works
                    </p>
                    <p className="mt-0.5">{activeComponent.howItWorks}</p>
                  </div>
                  <div>
                    <p className={`font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${secondaryText}`}>
                      Responsibilities
                    </p>
                    <ul className="mt-1 space-y-1">
                      {activeComponent.responsibilities.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 bg-[#E47A35]" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={`grid grid-cols-1 gap-2 border-t pt-2 ${hairline}`}>
                    <div>
                      <span className={`font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${secondaryText}`}>
                        Inputs:{' '}
                      </span>
                      <span>{activeComponent.inputs.join(', ')}</span>
                    </div>
                    <div>
                      <span className={`font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${secondaryText}`}>
                        Outputs:{' '}
                      </span>
                      <span>{activeComponent.outputs.join(', ')}</span>
                    </div>
                    <div>
                      <span className={`font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${secondaryText}`}>
                        Relationships:{' '}
                      </span>
                      <span className={secondaryText}>{activeComponent.relationships.join(' · ')}</span>
                    </div>
                  </div>
                </div>
              </details>

              <p className={`border-t pt-2 font-mono-tech text-[10.5px] ${hairline} ${secondaryText}`}>
                {activeComponent.technologies.join(' · ')}
              </p>

              <div className={`flex items-center justify-between gap-2 border-t pt-2.5 ${hairline}`}>
                <button
                  type="button"
                  onClick={() => onSelectHotspot(null)}
                  className="font-mono-tech text-[10px] uppercase tracking-[0.08em] text-[#E47A35] hover:underline"
                >
                  ← Project Overview
                </button>
                <div className="flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.06em]">
                  <button
                    type="button"
                    onClick={() => onSelectHotspot(prevCompIdx)}
                    className={`transition-colors hover:text-[#E47A35] ${secondaryText}`}
                  >
                    Prev
                  </button>
                  <span className={secondaryText}>
                    {activeComponent.index}/0{project.components.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectHotspot(nextCompIdx)}
                    className={`transition-colors hover:text-[#E47A35] ${secondaryText}`}
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          );
        }

        // STATE 1: PROJECT OVERVIEW (default when entering any project or browsing gallery)
        return (
          <div className={`border-t pt-3 space-y-2.5 ${hairline}`}>
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.08em] text-[#E47A35]">
                {inProjectWorld ? 'PROJECT OVERVIEW' : `WORLD ${project.index} / ${project.category}`}
              </p>
              <span className={`shrink-0 border px-2 py-0.5 font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${badgeBorder}`}>
                {project.status}
              </span>
            </div>
            <div>
              <h2 className="font-secondary text-xl font-semibold leading-tight">
                {project.title}
              </h2>
              <p className={`mt-0.5 text-[12.5px] font-medium ${secondaryText}`}>
                {project.subtitle}
              </p>
            </div>
            {project.honestyNote && (
              <p className={`border-l-2 border-[#E47A35] pl-2.5 text-[11.5px] leading-snug ${secondaryText}`}>
                {project.honestyNote}
              </p>
            )}
            {project.screenshotPath && (
              <div className={`overflow-hidden border ${hairline}`}>
                <img
                  src={project.screenshotPath}
                  alt={project.title}
                  className="h-32 w-full object-cover"
                />
              </div>
            )}
            <div className="space-y-2 text-[12.5px] leading-[1.52]">
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.08em] text-[#E47A35]">
                  Problem:{' '}
                </span>
                <span className={secondaryText}>{project.problem}</span>
              </div>
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.08em] text-[#E47A35]">
                  Solution:{' '}
                </span>
                <span>{project.solution}</span>
              </div>
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.08em] text-[#E47A35]">
                  Architecture:{' '}
                </span>
                <span className={secondaryText}>{project.architecture}</span>
              </div>
              <div>
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.08em] text-[#E47A35]">
                  Contribution:{' '}
                </span>
                <span className={secondaryText}>{project.contribution}</span>
              </div>
            </div>

            {project.verifiedMetrics && project.verifiedMetrics.length > 0 && (
              <div className={`grid grid-cols-2 gap-1.5 border-t pt-2 ${hairline}`}>
                {project.verifiedMetrics.map((metric) => (
                  <p key={metric} className={`border px-2 py-1 font-mono-tech text-[10px] ${hairline}`}>
                    {metric}
                  </p>
                ))}
              </div>
            )}

            {inProjectWorld && (
              <div className={`border-t pt-2.5 space-y-1.5 ${hairline}`}>
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.1em] text-[#E47A35]">
                  Inspect Components ({project.components.length})
                </p>
                <div className="flex flex-col">
                  {project.components.map((comp, idx) => (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => onSelectHotspot(idx)}
                      className={`group flex items-baseline justify-between gap-2 border-b py-1.5 text-left transition-colors hover:border-[#E47A35] ${hairline}`}
                    >
                      <span className="font-secondary text-[12.5px] font-medium group-hover:text-[#E47A35]">
                        <span className="font-mono-tech mr-1.5 text-[10px] opacity-65">
                          {comp.index}
                        </span>
                        {comp.name}
                      </span>
                      <ArrowRight
                        className="h-3 w-3 shrink-0 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:text-[#E47A35] group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <details className={`border-t pt-2 ${hairline}`}>
              <summary className="cursor-pointer select-none font-mono-tech text-[10px] uppercase tracking-[0.1em] text-[#E47A35]">
                How It Works & Key Features
              </summary>
              <div className="mt-2 space-y-2 text-[12px] leading-snug">
                <ol className="list-decimal space-y-1 pl-4">
                  {project.howItWorks.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <ul className="space-y-1 pt-1">
                  {project.keyFeatures.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 bg-[#E47A35]" aria-hidden="true" />
                      <span className={secondaryText}>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>

            <p className={`border-t pt-2 font-mono-tech text-[10.5px] ${hairline} ${secondaryText}`}>
              {project.technologies.join(' · ')}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 font-mono-tech text-[11px]">
              {project.repoHref ? (
                <a
                  href={project.repoHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 underline underline-offset-4 transition-colors hover:text-[#E47A35]"
                >
                  <span>Source Repo</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className={`text-[10.5px] ${secondaryText}`}>
                  Source repo unavailable
                </span>
              )}
              {project.demoHref && (
                <a
                  href={project.demoHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 underline underline-offset-4 transition-colors hover:text-[#E47A35]"
                >
                  <span>Live Demo</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
            {!inProjectWorld && (
              <div className="flex flex-wrap items-center gap-2 pt-1.5">
                <button
                  type="button"
                  onClick={() => onEnterProject(activeProject, 'details')}
                  className={ctaPrimary}
                >
                  <span>Enter World</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterProject(activeProject, 'experience')}
                  className={ctaSecondary}
                >
                  <span>Full View</span>
                </button>
              </div>
            )}
          </div>
        );
      }

      case 6:
        return null;

      case 7:
        return (
          <div className={`border-t pt-3.5 space-y-3.5 ${hairline}`}>
            <div className="flex items-center justify-between gap-2">
              <p className={`font-mono-tech text-[11px] uppercase tracking-[0.12em] ${secondaryText}`}>
                DIRECT CHANNELS
              </p>
              <button
                type="button"
                onClick={onToggleContactSound}
                aria-pressed={contactSoundEnabled}
                aria-label={contactSoundEnabled ? 'Mute contact sound effects' : 'Enable contact sound effects'}
                className={`inline-flex items-center gap-1 font-mono-tech text-[9.5px] uppercase tracking-[0.08em] transition-colors hover:text-[#E47A35] ${
                  contactSoundEnabled ? 'text-[#E47A35]' : secondaryText
                }`}
              >
                {contactSoundEnabled ? (
                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{contactSoundEnabled ? 'Sound On' : 'Muted'}</span>
              </button>
            </div>
            <ul className="space-y-3 px-0.5">
              {PERSONAL.contactLinks.map((link) => (
                <li key={link.id} className={`relative border-b pb-2.5 ${hairline}`}>
                  <a
                    ref={(el) => {
                      contactRowRefs.current[link.id] = el;
                    }}
                    href={link.href}
                    target={link.href.startsWith('http') || link.id === 'resume' ? '_blank' : undefined}
                    rel={link.href.startsWith('http') || link.id === 'resume' ? 'noreferrer' : undefined}
                    download={link.id === 'resume' ? 'Abhishek_Yadav_Resume.pdf' : undefined}
                    onMouseEnter={() => {
                      onHoverContact(link.id);
                      playContactHoverSound(link.id, contactSoundEnabled);
                    }}
                    onMouseLeave={() => {
                      if (hoveredContactId === link.id) {
                        onHoverContact(null);
                      }
                    }}
                    onFocus={() => {
                      onHoverContact(link.id);
                      playContactHoverSound(link.id, contactSoundEnabled);
                    }}
                    onBlur={() => {
                      if (hoveredContactId === link.id) {
                        onHoverContact(null);
                      }
                    }}
                    onPointerDown={() => {
                      const row = contactRowRefs.current[link.id];
                      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                      if (row && !prefersReduced) {
                        gsap.to(row, { scale: 0.98, duration: 0.1, ease: 'power2.out' });
                      }
                    }}
                    onPointerUp={() => {
                      const row = contactRowRefs.current[link.id];
                      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                      if (row && !prefersReduced) {
                        gsap.to(row, {
                          scale: hoveredContactId === link.id ? 1.02 : 1,
                          duration: 0.22,
                          ease: 'back.out(2)',
                        });
                      }
                    }}
                    onClick={() => {
                      playContactClickSound(link.id, contactSoundEnabled);
                    }}
                    className="flex items-center justify-between gap-2 py-0.5 px-1 text-[13px] will-change-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E47A35]"
                  >
                    <span className="flex shrink-0 items-center gap-2.5">
                      <span
                        ref={(el) => {
                          contactIconRefs.current[link.id] = el;
                        }}
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center border will-change-transform ${
                          isDark ? 'border-white/22 text-[#F5F5F5]' : 'border-black/22 text-[#101010]'
                        }`}
                      >
                        <ContactLogo id={link.id} className="h-[17px] w-[17px]" />
                      </span>
                      <span
                        ref={(el) => {
                          contactLabelRefs.current[link.id] = el;
                        }}
                        className="font-secondary font-medium"
                      >
                        {link.label}
                      </span>
                    </span>
                    <span className="inline-flex min-w-0 items-center">
                      <span
                        ref={(el) => {
                          contactValueRefs.current[link.id] = el;
                        }}
                        className={`truncate font-mono-tech text-[11.5px] ${secondaryText}`}
                      >
                        {link.value}
                      </span>
                      <span
                        ref={(el) => {
                          contactArrowRefs.current[link.id] = el;
                        }}
                        style={{ width: 0, marginLeft: 0, opacity: 0 }}
                        className="inline-flex shrink-0 overflow-hidden"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#E47A35]" aria-hidden="true" />
                      </span>
                    </span>
                  </a>
                  {link.note && (
                    <p className={`mt-1.5 pl-[42px] font-mono-tech text-[10.5px] opacity-80 ${secondaryText}`}>
                      {link.note}
                    </p>
                  )}
                  <span
                    ref={(el) => {
                      contactLineRefs.current[link.id] = el;
                    }}
                    aria-hidden="true"
                    style={{ transform: 'scaleX(0)' }}
                    className="pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] origin-left bg-[#E47A35]"
                  />
                </li>
              ))}
            </ul>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between ${primaryText}`}>
      {activeChapter === 4 && activeExploration !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-0 hidden w-[390px] bg-gradient-to-r from-[#080808]/95 via-[#080808]/82 to-transparent sm:block"
        />
      )}
      {inProjectWorld && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed inset-x-0 top-0 hidden h-[170px] bg-gradient-to-b sm:block ${
              isDark
                ? 'from-[#080808]/80 via-[#080808]/30 to-transparent'
                : 'from-[#F1F1EF]/75 via-[#F1F1EF]/25 to-transparent'
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed inset-y-0 left-0 hidden w-[390px] bg-gradient-to-r sm:block ${
              isDark
                ? 'from-[#080808]/82 via-[#080808]/48 to-transparent'
                : 'from-[#F1F1EF]/85 via-[#F1F1EF]/48 to-transparent'
            }`}
          />
        </>
      )}
      {/* Main editorial flanks leaving center 3D exhibition completely unobstructed */}
      <div className="relative z-10 flex flex-1 items-start justify-between px-5 pt-16 pb-24 sm:px-6 md:px-10 md:pt-20">
        {/* LEFT COLUMN */}
        <div
          key={`left-${activeChapter}-${inProjectWorld ? `w-${enteredProject}` : 'gal'}`}
          className={
            activeChapter === 6 && focusedPhotoId !== null
              ? 'pointer-events-none hidden'
              : `chapter-enter ${
                  activeChapter === 6
                    ? 'pointer-events-none max-w-[260px] sm:pointer-events-auto sm:max-w-[218px] md:max-w-[238px]'
                    : 'pointer-events-auto max-w-[280px] sm:max-w-[265px] md:max-w-[330px]'
                }`
          }
        >
          <p className="font-mono-tech mb-2 text-[10.5px] tracking-[0.14em] text-[#E47A35] sm:text-[11px]">
            {inProjectWorld
              ? `WORLD ${project.index} / 0${PROJECTS.length} — ${project.category}`
              : `CHAPTER ${chapter.index} — ${chapter.shortLabel}`}
          </p>

          {activeChapter === 0 && (
            <div className="space-y-3">
              <h1 className="font-display text-4xl leading-[0.95] tracking-wide md:text-[54px]">
                {PERSONAL.displayName}
              </h1>
              <p className="font-secondary text-[13px] font-medium leading-snug sm:text-sm md:text-[15px]">
                {PERSONAL.shortRole}
              </p>
              <p className={`hidden text-[13px] leading-[1.6] sm:block md:text-[14px] ${secondaryText}`}>
                {PERSONAL.tagline}
              </p>
              <div className="chapter-stagger flex flex-wrap items-center gap-2.5 pt-1.5">
                <button
                  type="button"
                  onClick={() => onGoToChapter(5)}
                  className={ctaPrimary}
                >
                  <span>View My Work</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <a
                  href={RESUME_URL}
                  download="Abhishek_Yadav_Resume.pdf"
                  className={ctaSecondary}
                >
                  <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download Resume</span>
                </a>
              </div>
              <button
                type="button"
                onClick={() => onGoToChapter(1)}
                className={`hidden sm:inline-flex items-center gap-1.5 pt-1.5 font-mono-tech text-[10.5px] tracking-[0.14em] transition-colors hover:text-[#E47A35] ${secondaryText}`}
              >
                <span>SCROLL TO EXPLORE</span>
                <ArrowDown className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          )}

          {activeChapter === 1 && (
            <div className="space-y-3">
              <h1 className="font-display text-3xl leading-[0.98] tracking-wide sm:text-4xl md:text-5xl">
                {chapter.title}
              </h1>
              <p className="font-secondary text-[13px] font-semibold uppercase tracking-[0.06em]">
                {PERSONAL.institution}
              </p>
              <p className={`hidden text-[13.5px] leading-[1.62] sm:block ${secondaryText}`}>
                Pursuing {PERSONAL.degree}, specializing in {PERSONAL.specialization} ({PERSONAL.expectedGraduation}).
              </p>
            </div>
          )}

          {activeChapter === 2 && (
            <div className="space-y-2.5">
              <h1 className="font-display text-3xl leading-[0.98] tracking-wide sm:text-4xl md:text-[44px]">
                {chapter.title}
              </h1>
              <p className={`hidden text-[12px] leading-[1.5] sm:block ${secondaryText}`}>
                {globalSkillCounts.total} technologies across {SKILL_CATEGORIES.length} categories — {globalSkillCounts.handsOn} hands-on, {globalSkillCounts.working} working, {globalSkillCounts.exposure} exposure.
              </p>
              <div
                className="no-scrollbar mt-1 hidden max-h-[calc(100vh-310px)] max-w-[244px] flex-col gap-0.5 overflow-y-auto border border-white/12 bg-[#0C0C0C]/95 p-2.5 sm:flex"
                role="tablist"
                aria-label="Skill categories"
              >
                {SKILL_CATEGORIES.map((cat, idx) => {
                  const active = idx === activeSkillCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectSkillCategory(idx)}
                      className={`flex items-baseline justify-between gap-2 border-b py-1 text-left transition-colors ${
                        active ? tabActive : tabIdle
                      }`}
                    >
                      <span className="truncate font-secondary text-[12px] font-medium">
                        <span className="font-mono-tech mr-1.5 text-[9.5px] text-[#E47A35]">
                          {cat.index}
                        </span>
                        {cat.shortLabel}
                      </span>
                      <span className={`shrink-0 font-mono-tech text-[9px] ${secondaryText}`}>
                        {cat.items.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeChapter === 3 && (
            <div className="space-y-3">
              <h1 className="font-display text-3xl leading-[0.98] tracking-wide sm:text-4xl md:text-[46px]">
                {chapter.title}
              </h1>

              {selectedExperience ? (
                <div className="space-y-1.5 border-l-2 border-[#E47A35] pl-3">
                  <p className="font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#E47A35]">
                    EXPERIENCE {selectedExperience.index} · {selectedExperience.duration}
                  </p>
                  <p className="font-secondary text-[14.5px] font-semibold text-[#101010]">
                    {selectedExperience.company} — {selectedExperience.role}
                  </p>
                  <p className={`hidden text-[12.5px] leading-[1.54] sm:block ${secondaryText}`}>
                    {selectedExperience.intro}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="font-secondary text-[14px] font-semibold text-[#101010]">
                    Two Separate Internships — AIonOS
                  </p>
                  <p className={`hidden text-[12.5px] leading-[1.54] sm:block ${secondaryText}`}>
                    Select either summer internship below — or click either 3D installation on the stage — to inspect its role, work, and stack.
                  </p>
                </div>
              )}

              {/* Prominent Two-Experience Switcher (Desktop & Tablet) */}
              <div
                className="hidden flex-col gap-1.5 pt-1 sm:flex"
                role="tablist"
                aria-label="AIonOS internship experiences"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeExperience === null}
                  onClick={() => onSelectExperience(null)}
                  className={`flex items-center justify-between gap-2 border px-3 py-2 text-left transition-colors ${
                    activeExperience === null
                      ? 'border-[#E47A35] bg-[#E47A35]/12 text-[#101010]'
                      : 'border-black/14 bg-[#F7F7F5]/88 text-[#4B4B47] hover:border-black/40 hover:text-[#101010]'
                  }`}
                >
                  <span className="font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.09em]">
                    Overview — Both Terms
                  </span>
                  <span className="font-mono-tech text-[10px] text-[#E47A35]">02</span>
                </button>

                {PERSONAL.experiences.map((exp) => {
                  const isActive = activeExperience === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => onSelectExperience(exp.id)}
                      className={`border-l-2 border px-3 py-2.5 text-left transition-all ${
                        isActive
                          ? 'border-[#E47A35] border-l-[#E47A35] bg-white text-[#101010]'
                          : 'border-black/14 border-l-black/22 bg-[#F7F7F5]/88 text-[#222220] hover:border-[#E47A35]/70 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-secondary text-[13.5px] font-semibold">
                          {exp.shortLabel}
                        </span>
                        <span
                          className={`font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${
                            isActive ? 'text-[#E47A35]' : 'text-[#5C5C57]'
                          }`}
                        >
                          {exp.index}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono-tech text-[10px] tracking-[0.04em] text-[#4B4B47]">
                        {exp.company} · {exp.duration}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeChapter === 4 && (
            <div className="space-y-2.5 sm:space-y-3">
              <h1 className="font-display text-3xl leading-[0.98] tracking-wide sm:text-[36px] md:text-[46px]">
                {chapter.title}
              </h1>
              <p className="font-secondary text-[13.5px] font-medium sm:text-[15px]">
                {chapter.subtitle}
              </p>
              <p className={`hidden text-[12.5px] leading-[1.55] sm:block ${secondaryText}`}>
                A spatial research gallery spanning six areas of technical curiosity, experimentation, and learning.
              </p>
              <div
                className="chapter-stagger mt-1.5 hidden flex-col gap-0.5 sm:flex"
                role="tablist"
                aria-label="Exploration exhibits"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeExploration === null}
                  onClick={() => onSelectExploration(null)}
                  className={`flex items-baseline justify-between gap-2 border-b py-1.5 text-left transition-colors ${
                    activeExploration === null ? tabActive : tabIdle
                  }`}
                >
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.08em]">
                    Gallery Overview
                  </span>
                  {activeExploration === null && (
                    <span className="font-mono-tech text-[9.5px] uppercase tracking-[0.08em] text-[#E47A35]">
                      ACTIVE
                    </span>
                  )}
                </button>
                {EXPLORATIONS.map((ex, idx) => {
                  const active = idx === activeExploration;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectExploration(idx)}
                      className={`flex items-baseline justify-between gap-2 border-b py-1.5 text-left transition-colors ${
                        active ? tabActive : tabIdle
                      }`}
                    >
                      <span className="font-secondary text-[13.5px] font-medium whitespace-nowrap">
                        <span className="font-mono-tech mr-2 text-[10.5px] opacity-75">
                          {ex.index}
                        </span>
                        {ex.shortLabel}
                      </span>
                      {active && (
                        <span className="font-mono-tech text-[9.5px] uppercase tracking-[0.08em] text-[#E47A35]">
                          FOCUSED
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeChapter === 5 && !inProjectWorld && (
            <div className="space-y-2.5">
              <h1 className="font-display text-3xl leading-[0.98] tracking-wide sm:text-[36px] md:text-[46px]">
                {chapter.title}
              </h1>
              <p className={`hidden text-[12.5px] leading-snug sm:block ${secondaryText}`}>
                Nine interactive technical worlds. Select a project or click its display portal to step inside.
              </p>
              <div
                className="chapter-stagger mt-1.5 hidden flex-col gap-0.5 sm:flex"
                role="tablist"
                aria-label="Selected projects"
              >
                {PROJECTS.map((proj, idx) => {
                  const active = idx === activeProject;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectProject(idx)}
                      className={`group flex items-baseline justify-between gap-2 border-b py-1.5 text-left transition-colors ${
                        active ? tabActive : tabIdle
                      }`}
                    >
                      <span className="font-secondary text-[13.5px] font-medium whitespace-nowrap">
                        <span className="font-mono-tech mr-2 text-[10.5px] opacity-70">
                          {proj.index}
                        </span>
                        {proj.title}
                      </span>
                      {active && (
                        <span className="font-mono-tech text-[9px] uppercase tracking-[0.08em] text-[#E47A35]">
                          ACTIVE
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeChapter === 5 && inProjectWorld && (
            <div className="space-y-2">
              <h1 className="font-display text-3xl leading-[0.96] tracking-wide sm:text-[42px] md:text-[50px]">
                {project.title.toUpperCase()}
              </h1>
              <p className="font-secondary text-[13px] font-medium leading-snug sm:text-[14.5px]">
                {project.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className={`border px-2 py-0.5 font-mono-tech text-[9.5px] uppercase tracking-[0.08em] ${badgeBorder}`}>
                  {project.status}
                </span>
                <span className={`hidden font-mono-tech text-[10px] sm:inline ${secondaryText}`}>
                  {activeComponent ? `Inspecting: ${activeComponent.name}` : project.worldTheme}
                </span>
              </div>
            </div>
          )}

          {activeChapter === 6 && (
            <div className="space-y-3">
              <h1 className="font-display text-3xl leading-[0.98] tracking-wide sm:text-4xl md:text-5xl">
                {chapter.title}
              </h1>
              <p className={`hidden text-[12.5px] leading-[1.55] sm:block ${secondaryText}`}>
                {INTEREST_SECTIONS.filter((s) => s.enabled)[0]?.summary}
              </p>
              <div className="hidden border border-white/12 bg-[#080808]/88 p-3 sm:block">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="flex items-baseline gap-2">
                    <span className="font-mono-tech text-[9.5px] text-[#E47A35]">
                      {INTEREST_SECTIONS.filter((s) => s.enabled)[0]?.index ?? '01'}
                    </span>
                    <span className="font-secondary text-[13px] font-medium text-[#F5F5F5]">
                      Photography
                    </span>
                  </span>
                  <span className="font-mono-tech text-[9.5px] opacity-80">
                    {PHOTOGRAPHS.length}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeChapter === 7 && (
            <div className="space-y-3">
              <h1 className="font-display text-3xl leading-[0.98] tracking-wide sm:text-4xl md:text-5xl">
                {chapter.title}
              </h1>
              <p className={`hidden text-[13.5px] leading-[1.62] sm:block ${secondaryText}`}>
                {PERSONAL.closingMessage}
              </p>
              <button
                type="button"
                onClick={() => onGoToChapter(0)}
                className={`mt-1 hidden border-b pb-0.5 font-mono-tech text-[11.5px] transition-colors hover:border-[#E47A35] hover:text-[#E47A35] sm:inline-block ${hairline}`}
              >
                Return to Chapter 00
              </button>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (tablet & desktop; hidden in Interests gallery & unobstructed Project World Experience Mode) */}
        {(!inProjectWorld || worldMode === 'details') && activeChapter !== 6 && (
          <aside
            key={`right-${activeChapter}-${activeChapter === 2 ? `${activeSkillCategory}-${activeSkillId ?? 'cat'}` : activeChapter === 3 ? (activeExperience ?? 'overview') : activeChapter === 5 ? (inProjectWorld ? `d-${enteredProject}-${activeComponent?.id ?? 'overview'}` : activeProject) : activeChapter === 4 ? String(activeExploration) : ''}`}
            className={`chapter-enter-delayed no-scrollbar pointer-events-auto hidden max-h-[calc(100vh-176px)] overflow-y-auto sm:block ${
              activeChapter === 3
                ? 'w-[316px] md:w-[366px] lg:w-[388px] border border-black/14 bg-[#F7F7F5]/96 p-4 md:p-5'
                : activeChapter === 5 && inProjectWorld
                ? `max-w-[300px] md:max-w-[342px] border p-4 ${solidSurface}`
                : activeChapter === 5
                ? 'max-w-[275px] md:max-w-[316px] border border-black/12 bg-[#F1F1EF]/95 p-3.5'
                : activeChapter === 2
                ? 'max-w-[298px] md:max-w-[344px] border border-white/14 bg-[#0C0C0C] p-4'
                : activeChapter === 4 && activeExploration !== null
                ? 'max-w-[295px] md:max-w-[330px] border border-white/14 bg-[#080808]/92 p-4'
                : activeChapter === 4
                ? 'max-w-[295px] md:max-w-[330px] bg-[#080808]/84 p-3.5 border border-white/12'
                : 'max-w-[290px] md:max-w-[324px] pr-1'
            }`}
          >
            {renderRightContent(false)}
          </aside>
        )}
      </div>

      {/* MINIMAL FOCUS CONTROLS (desktop & tablet when zoomed into a 3D photograph frame in Chapter 06) */}
      {activeChapter === 6 && focusedPhotoId !== null && (() => {
        const focusedIdx = PHOTOGRAPHS.findIndex((p) => p.id === focusedPhotoId);
        const focusedPhoto = focusedIdx >= 0 ? PHOTOGRAPHS[focusedIdx] : null;
        if (!focusedPhoto) return null;
        return (
          <div className="pointer-events-none fixed inset-x-0 bottom-[68px] z-20 hidden justify-center px-4 sm:flex">
            <div
              className={`pointer-events-auto flex items-center gap-3 border px-3 py-1.5 ${solidSurface}`}
              role="toolbar"
              aria-label="Focused photograph controls"
            >
              <button
                type="button"
                onClick={() => onSelectPhoto(null)}
                className={`inline-flex items-center gap-1 border-r pr-2.5 font-mono-tech text-[10.5px] uppercase tracking-[0.08em] transition-colors hover:text-[#E47A35] ${hairline}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const prevIdx = stepLightboxIndex(focusedIdx, -1, PHOTOGRAPHS.length);
                  if (prevIdx >= 0) onSelectPhoto(PHOTOGRAPHS[prevIdx].id);
                }}
                aria-label="Previous photograph"
                className="px-1.5 py-0.5 font-mono-tech text-[10px] uppercase tracking-[0.06em] transition-colors hover:text-[#E47A35]"
              >
                Prev
              </button>
              <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[#E47A35]">
                {focusedPhoto.index} / {String(PHOTOGRAPHS.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextIdx = stepLightboxIndex(focusedIdx, 1, PHOTOGRAPHS.length);
                  if (nextIdx >= 0) onSelectPhoto(PHOTOGRAPHS[nextIdx].id);
                }}
                aria-label="Next photograph"
                className="px-1.5 py-0.5 font-mono-tech text-[10px] uppercase tracking-[0.06em] transition-colors hover:text-[#E47A35]"
              >
                Next
              </button>
            </div>
          </div>
        );
      })()}

      {/* UNIFIED BOTTOM WORLD DOCK (desktop & tablet when stepped inside one of the 9 project worlds) */}
      {inProjectWorld && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[66px] z-20 hidden flex-col items-center gap-2 px-4 sm:flex">
          {activeSpot && worldMode === 'experience' && (
            <div className={`pointer-events-auto max-w-[540px] border px-4 py-2 text-center ${solidSurface}`}>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#E47A35]">
                {activeSpot.label}
              </p>
              <p className={`mt-0.5 text-[12.5px] leading-snug ${secondaryText}`}>
                {activeSpot.caption}
              </p>
            </div>
          )}

          <div
            className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 border px-3 py-2 ${solidSurface}`}
            role="toolbar"
            aria-label="Project world controls"
          >
            <button
              type="button"
              onClick={() => onEnterProject(null)}
              className={`inline-flex items-center gap-1 border-r pr-2.5 font-mono-tech text-[10.5px] uppercase tracking-[0.08em] transition-colors hover:text-[#E47A35] ${hairline}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exhibition</span>
            </button>

            {/* Experience vs Project Details mode toggle */}
            <div className={`flex items-center gap-1 border-r pr-2.5 ${hairline}`} role="group" aria-label="View mode">
              <button
                type="button"
                onClick={() => onChangeWorldMode('experience')}
                className={`px-2 py-1 font-mono-tech text-[10px] uppercase tracking-[0.08em] transition-colors ${
                  worldMode === 'experience'
                    ? 'bg-[#E47A35] text-[#080808] font-medium'
                    : `${secondaryText} hover:text-[#E47A35]`
                }`}
              >
                Experience
              </button>
              <button
                type="button"
                onClick={() => onChangeWorldMode('details')}
                className={`px-2 py-1 font-mono-tech text-[10px] uppercase tracking-[0.08em] transition-colors ${
                  worldMode === 'details'
                    ? 'bg-[#E47A35] text-[#080808] font-medium'
                    : `${secondaryText} hover:text-[#E47A35]`
                }`}
              >
                Details
              </button>
            </div>

            {/* World-specific interactive hotspot focus controls */}
            {project.hotspots.length > 0 && (
              <div className={`flex items-center gap-3 border-r pr-3 ${hairline}`} role="group" aria-label="Inspect points">
                <button
                  type="button"
                  onClick={() => onSelectHotspot(null)}
                  className={`border-b pb-0.5 font-mono-tech text-[10px] uppercase tracking-[0.06em] transition-colors ${
                    activeHotspot === null ? 'border-[#E47A35] text-[#E47A35]' : `border-transparent ${secondaryText}`
                  }`}
                >
                  Overview
                </button>
                {project.hotspots.map((spot, idx) => (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => onSelectHotspot(activeHotspot === idx ? null : idx)}
                    className={`border-b pb-0.5 font-mono-tech text-[10px] uppercase tracking-[0.06em] transition-colors ${
                      activeHotspot === idx ? 'border-[#E47A35] text-[#E47A35]' : `border-transparent ${secondaryText}`
                    }`}
                  >
                    {spot.label}
                  </button>
                ))}
              </div>
            )}

            {/* Prev / Next world hopping */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onEnterProject(
                    cycleProjectWorld(enteredProject!, -1, PROJECTS.length),
                    worldMode
                  )
                }
                aria-label="Previous project world"
                className="px-1.5 py-1 font-mono-tech text-[10px] uppercase tracking-[0.06em] transition-colors hover:text-[#E47A35]"
              >
                Prev
              </button>
              <span className={`font-mono-tech text-[10px] ${secondaryText}`}>
                {project.index}/0{PROJECTS.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  onEnterProject(
                    cycleProjectWorld(enteredProject!, 1, PROJECTS.length),
                    worldMode
                  )
                }
                aria-label="Next project world"
                className="px-1.5 py-1 font-mono-tech text-[10px] uppercase tracking-[0.06em] transition-colors hover:text-[#E47A35]"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM DOCK (keeps 3D stage clear while keeping all employer details 1 tap away) */}
      <div className="pointer-events-auto fixed inset-x-4 bottom-[66px] z-20 flex flex-col gap-2 sm:hidden">
        {activeChapter === 2 && (
          <div
            ref={mobileSkillStripRef}
            className={`no-scrollbar flex items-center gap-2 overflow-x-auto border px-2.5 py-2 ${solidSurface}`}
            role="tablist"
            aria-label="Skill categories"
          >
            {SKILL_CATEGORIES.map((cat, idx) => {
              const active = idx === activeSkillCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectSkillCategory(idx)}
                  className={`shrink-0 whitespace-nowrap border px-2 py-0.5 font-mono-tech text-[11px] transition-colors ${
                    active
                      ? 'border-[#E47A35] bg-[#E47A35]/15 text-[#E47A35]'
                      : `border-transparent ${secondaryText}`
                  }`}
                >
                  {cat.index} {cat.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        {activeChapter === 3 && (
          <div
            className={`no-scrollbar flex items-center gap-2 overflow-x-auto border px-3 py-2 ${solidSurface}`}
            role="tablist"
            aria-label="AIonOS internship experiences"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeExperience === null}
              onClick={() => onSelectExperience(null)}
              className={`shrink-0 whitespace-nowrap border px-2.5 py-1 font-mono-tech text-[10.5px] uppercase transition-colors ${
                activeExperience === null
                  ? 'border-[#E47A35] bg-[#E47A35]/15 text-[#101010]'
                  : `border-transparent ${secondaryText}`
              }`}
            >
              Overview
            </button>
            {PERSONAL.experiences.map((exp) => {
              const active = activeExperience === exp.id;
              return (
                <button
                  key={exp.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectExperience(exp.id)}
                  className={`shrink-0 whitespace-nowrap border px-2.5 py-1 font-mono-tech text-[10.5px] uppercase transition-colors ${
                    active
                      ? 'border-[#E47A35] bg-[#E47A35]/15 text-[#101010]'
                      : `border-transparent ${secondaryText}`
                  }`}
                >
                  {exp.year} · {exp.id === 'cv-2025' ? 'Vision' : 'Speech'}
                </button>
              );
            })}
          </div>
        )}

        {activeChapter === 4 && (
          <div
            className={`no-scrollbar flex items-center gap-3 overflow-x-auto border px-3 py-2 ${solidSurface}`}
            role="tablist"
            aria-label="Exploration exhibits"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeExploration === null}
              onClick={() => onSelectExploration(null)}
              className={`shrink-0 whitespace-nowrap border-b pb-0.5 font-mono-tech text-[11px] transition-colors ${
                activeExploration === null
                  ? 'border-[#E47A35] text-[#E47A35]'
                  : `border-transparent ${secondaryText}`
              }`}
            >
              Overview
            </button>
            {EXPLORATIONS.map((ex, idx) => {
              const active = idx === activeExploration;
              return (
                <button
                  key={ex.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectExploration(idx)}
                  className={`shrink-0 whitespace-nowrap border-b pb-0.5 font-mono-tech text-[11px] transition-colors ${
                    active ? 'border-[#E47A35] text-[#E47A35]' : `border-transparent ${secondaryText}`
                  }`}
                >
                  {ex.index} {ex.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        {activeChapter === 5 && !inProjectWorld && (
          <div
            className={`no-scrollbar flex items-center gap-3 overflow-x-auto border px-3 py-2 ${solidSurface}`}
            role="tablist"
            aria-label="Selected projects"
          >
            {PROJECTS.map((proj, idx) => {
              const active = idx === activeProject;
              return (
                <button
                  key={proj.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectProject(idx)}
                  className={`shrink-0 whitespace-nowrap border-b pb-0.5 font-mono-tech text-[11px] transition-colors ${
                    active ? 'border-[#E47A35] text-[#E47A35]' : `border-transparent ${secondaryText}`
                  }`}
                >
                  {proj.index} {proj.title}
                </button>
              );
            })}
          </div>
        )}

        {activeChapter === 5 && inProjectWorld && (
          <div
            className={`no-scrollbar flex items-center gap-2.5 overflow-x-auto border px-3 py-2 ${solidSurface}`}
            role="toolbar"
            aria-label="World controls"
          >
            <button
              type="button"
              onClick={() => onEnterProject(null)}
              className="shrink-0 whitespace-nowrap font-mono-tech text-[10.5px] uppercase text-[#E47A35]"
            >
              ← Exit
            </button>
            <button
              type="button"
              onClick={() => onSelectHotspot(null)}
              className={`shrink-0 whitespace-nowrap border-b pb-0.5 font-mono-tech text-[10.5px] ${
                activeHotspot === null ? 'border-[#E47A35] text-[#E47A35]' : `border-transparent ${secondaryText}`
              }`}
            >
              Overview
            </button>
            {project.hotspots.map((spot, idx) => (
              <button
                key={spot.id}
                type="button"
                onClick={() => onSelectHotspot(activeHotspot === idx ? null : idx)}
                className={`shrink-0 whitespace-nowrap border-b pb-0.5 font-mono-tech text-[10.5px] ${
                  activeHotspot === idx ? 'border-[#E47A35] text-[#E47A35]' : `border-transparent ${secondaryText}`
                }`}
              >
                {spot.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <p className={`truncate font-mono-tech text-[11px] ${secondaryText}`}>
            {activeChapter === 0
              ? 'Software · Applied AI · Security'
              : activeChapter === 2
              ? inspectedSkill && inspectedSkill.categoryIndex === activeSkillCategory
                ? `${inspectedSkill.skill.name} · ${inspectedSkill.skill.level}`
                : `${skillCategory.index} ${skillCategory.shortLabel} (${skillCategory.items.length})`
              : activeChapter === 3
              ? selectedExperience
                ? `${selectedExperience.company} · ${selectedExperience.duration}`
                : 'AIonOS · 2 Separate Internships'
              : activeChapter === 4
              ? exploration
                ? `${exploration.index} ${exploration.title}`
                : 'Beyond what I build.'
              : activeChapter === 5 && inProjectWorld
              ? activeSpot
                ? activeSpot.label
                : `${project.index}/0${PROJECTS.length} ${project.title}`
              : activeChapter === 5
              ? `${project.title} — ${project.status}`
              : activeChapter === 6
              ? 'Photography'
              : chapter.subtitle}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            {activeChapter === 5 && !inProjectWorld && (
              <button
                type="button"
                onClick={() => onEnterProject(activeProject, 'details')}
                className="bg-[#E47A35] px-2.5 py-1.5 font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#080808]"
              >
                Enter
              </button>
            )}
            {activeChapter === 6 && focusedPhotoId !== null && (() => {
              const focusedIdx = PHOTOGRAPHS.findIndex((p) => p.id === focusedPhotoId);
              if (focusedIdx < 0) return null;
              return (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx = stepLightboxIndex(focusedIdx, -1, PHOTOGRAPHS.length);
                      if (prevIdx >= 0) onSelectPhoto(PHOTOGRAPHS[prevIdx].id);
                    }}
                    aria-label="Previous photograph"
                    className={`border px-2 py-1.5 font-mono-tech text-[10px] uppercase tracking-[0.08em] ${solidSurface}`}
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = stepLightboxIndex(focusedIdx, 1, PHOTOGRAPHS.length);
                      if (nextIdx >= 0) onSelectPhoto(PHOTOGRAPHS[nextIdx].id);
                    }}
                    aria-label="Next photograph"
                    className={`border px-2 py-1.5 font-mono-tech text-[10px] uppercase tracking-[0.08em] ${solidSurface}`}
                  >
                    Next
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(null)}
                    className="bg-[#E47A35] px-2.5 py-1.5 font-mono-tech text-[10px] font-medium uppercase tracking-[0.08em] text-[#080808]"
                  >
                    Back
                  </button>
                </>
              );
            })()}
            {activeChapter !== 6 && (
              <button
                type="button"
                onClick={() => setMobileSheetOpen((open) => !open)}
                className={`shrink-0 whitespace-nowrap border px-3 py-1.5 font-mono-tech text-[10.5px] uppercase tracking-[0.08em] ${solidSurface}`}
              >
                {mobileSheetOpen ? 'Close' : 'Details'}
              </button>
            )}
          </div>
        </div>

        {mobileSheetOpen && (
          <div
            className={`no-scrollbar max-h-[56vh] overflow-y-auto border p-4 ${solidSurface}`}
            role="dialog"
            aria-label={`${chapter.title} details`}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono-tech text-[10.5px] tracking-[0.12em] text-[#E47A35]">
                {inProjectWorld
                  ? activeComponent
                    ? `COMPONENT ${activeComponent.index} — ${project.title.toUpperCase()}`
                    : `PROJECT OVERVIEW — ${project.title.toUpperCase()}`
                  : `${chapter.index} — ${chapter.shortLabel}`}
              </span>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close details"
                className="p-0.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {activeChapter === 0 && (
              <p className={`mb-3 text-[13px] leading-relaxed ${secondaryText}`}>
                {PERSONAL.tagline}
              </p>
            )}
            {activeChapter === 7 && (
              <p className={`mb-3 text-[13px] leading-relaxed ${secondaryText}`}>
                {PERSONAL.closingMessage}
              </p>
            )}
            {renderRightContent(true)}
          </div>
        )}
      </div>
    </div>
  );
}
