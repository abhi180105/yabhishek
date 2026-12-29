import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHAPTERS } from '../../data/chapters';
import { EXPLORATIONS } from '../../data/explorations';
import { PHOTOGRAPHS } from '../../data/interests';
import { PROJECTS } from '../../data/projects';
import { computePhotoFocusCameraPose, getPhotoGalleryLayout } from '../../utils/interestsHelpers';
import { type ContactLink, EMAIL_ADDRESS, type ExperienceId, PERSONAL } from '../../data/personal';
import { playContactClickSound, playContactHoverSound } from '../../utils/contactAudio';
import {
  type CameraOrbitPose,
  type CameraOrbitStart,
  computeCameraOrbitDuration,
  computeTurntablePlan,
  damp,
  evaluateCameraOrbitInto,
  evaluateTurntableSpin,
  shortestAngleDelta,
} from '../../utils/exhibitionMath';
import { createPerspectiveRoom } from './PerspectiveRoom';
import { createPedestal } from './Pedestal';
import { createPortraitArtwork } from './Artwork/PortraitArtwork';
import { createBeginningArtwork } from './Artwork/BeginningArtwork';
import { createEngineeringArtwork } from './Artwork/EngineeringArtwork';
import { createExplorationsArtwork } from './Artwork/ExplorationsArtwork';
import { createInterestsArtwork } from './Artwork/InterestsArtwork';
import { createAIArtwork } from './Artwork/AIArtwork';
import { createProjectWorldsManager } from './Worlds/ProjectWorldsManager';
import { createTransitionField } from './Artwork/TransitionField';
import {
  computeWorldCameraPose,
  computeWorldTransitionBlend,
} from '../../utils/projectWorlds';

interface ExperienceProps {
  activeChapter: number;
  activeProject: number;
  enteredProject: number | null;
  activeHotspot: number | null;
  activeExperience: ExperienceId | null;
  activeExploration: number | null;
  activeSkillCategory: number;
  hoveredPhotoId: string | null;
  focusedPhotoId: string | null;
  hoveredContactId: ContactLink['id'] | null;
  contactSoundEnabled: boolean;
  onHoverContact: (id: ContactLink['id'] | null) => void;
  onHoverPhoto: (id: string | null) => void;
  onSelectPhoto: (id: string | null) => void;
  onSelectExperience: (id: ExperienceId | null) => void;
  onSelectSkillCategory: (index: number) => void;
  onSelectExploration: (index: number | null) => void;
  onEnterProject: (index: number | null) => void;
  onSelectHotspot: (index: number | null) => void;
  scrollProgressRef: MutableRefObject<number>;
  onReady: () => void;
  reducedMotion: boolean;
}

const DARK_BG = new THREE.Color('#080808');
const LIGHT_BG = new THREE.Color('#F1F1EF');
const _camTarget = new THREE.Vector3();
const _targetColor = new THREE.Color();
const _worldBg = new THREE.Color();
const _worldFog = new THREE.Color();
const _worldHemiSky = new THREE.Color();
const _worldHemiGround = new THREE.Color();
const _worldKeyCol = new THREE.Color();
const _worldFillCol = new THREE.Color();
const _worldRimCol = new THREE.Color();
const _baseHemiSky = new THREE.Color(0xeef2f7);
const _baseHemiGround = new THREE.Color(0x10100e);
const _baseKeyCol = new THREE.Color(0xffeedb);
const _baseFillCol = new THREE.Color(0xc2d2e6);
const _baseRimCol = new THREE.Color(0xe47a35);
const _anchorCenter = new THREE.Vector3();
const _anchorEdge = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _orbitStart: CameraOrbitStart = {
  posX: 0,
  posY: 0,
  posZ: 0,
  targetX: 0,
  targetY: 0,
  targetZ: 0,
};
const _orbitOut: CameraOrbitPose = {
  posX: 0,
  posY: 0,
  posZ: 0,
  targetX: 0,
  targetY: 0,
  targetZ: 0,
  done: true,
};

export function Experience({
  activeChapter,
  activeProject,
  enteredProject,
  activeHotspot,
  activeExperience,
  activeExploration,
  activeSkillCategory,
  hoveredPhotoId,
  focusedPhotoId,
  hoveredContactId,
  contactSoundEnabled,
  onHoverContact,
  onHoverPhoto,
  onSelectPhoto,
  onSelectExperience,
  onSelectSkillCategory,
  onSelectExploration,
  onEnterProject,
  onSelectHotspot,
  scrollProgressRef,
  onReady,
  reducedMotion,
}: ExperienceProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const contactLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const contactGlowRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const [webglError, setWebglError] = useState(false);

  // Smooth GSAP hover scale & glow synced across Direct Channels + floating 3D contact links
  useEffect(() => {
    if (activeChapter !== 7) return;
    const dur = reducedMotion ? 0 : 0.34;
    const activeGlowTweens: gsap.core.Tween[] = [];

    PERSONAL.contactLinks.forEach((link) => {
      const glowEl = contactGlowRefs.current[link.id];
      if (!glowEl) return;
      gsap.killTweensOf(glowEl);
      const isHovered = hoveredContactId === link.id;
      if (isHovered) {
        gsap.to(glowEl, {
          scale: reducedMotion ? 1 : 1.1,
          opacity: 1,
          boxShadow: '0 0 28px rgba(228, 122, 53, 0.36)',
          duration: dur,
          ease: 'back.out(1.7)',
          overwrite: 'auto',
        });
        if (!reducedMotion) {
          activeGlowTweens.push(
            gsap.to(glowEl, {
              boxShadow: '0 0 38px rgba(228, 122, 53, 0.56)',
              duration: 1.1,
              delay: 0.32,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
            })
          );
        }
      } else {
        gsap.to(glowEl, {
          scale: 0.94,
          opacity: 0,
          boxShadow: '0 0 0px rgba(228, 122, 53, 0)',
          duration: reducedMotion ? 0 : 0.24,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      }
    });

    return () => {
      activeGlowTweens.forEach((t) => t.kill());
      PERSONAL.contactLinks.forEach((link) => {
        const glowEl = contactGlowRefs.current[link.id];
        if (glowEl) gsap.killTweensOf(glowEl);
      });
    };
  }, [activeChapter, hoveredContactId, reducedMotion]);

  const propsRef = useRef({
    activeChapter,
    activeProject,
    enteredProject,
    activeHotspot,
    activeExperience,
    activeExploration,
    activeSkillCategory,
    hoveredPhotoId,
    focusedPhotoId,
    hoveredContactId,
    contactSoundEnabled,
    onHoverContact,
    onHoverPhoto,
    onSelectPhoto,
    onSelectExperience,
    onSelectSkillCategory,
    onSelectExploration,
    onEnterProject,
    onSelectHotspot,
    scrollProgressRef,
    onReady,
    reducedMotion,
  });
  propsRef.current = {
    activeChapter,
    activeProject,
    enteredProject,
    activeHotspot,
    activeExperience,
    activeExploration,
    activeSkillCategory,
    hoveredPhotoId,
    focusedPhotoId,
    hoveredContactId,
    contactSoundEnabled,
    onHoverContact,
    onHoverPhoto,
    onSelectPhoto,
    onSelectExperience,
    onSelectSkillCategory,
    onSelectExploration,
    onEnterProject,
    onSelectHotspot,
    scrollProgressRef,
    onReady,
    reducedMotion,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL detection from GPU renderer string (never UA)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      propsRef.current.onReady();
      return;
    }

    let isCompact = window.innerWidth < 768;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isCompact ? 1.5 : 2)
    );
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    renderer.shadowMap.enabled = !isCompact;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'exhibition-canvas');
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = DARK_BG.clone();
    scene.fog = new THREE.Fog(DARK_BG.getHex(), 9.2, 22);

    // Mandatory studio environment map for crisp monochrome metallic reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      isCompact ? 46 : 38,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      60
    );
    // Start slightly pulled back for a gentle cinematic opening dolly-in
    camera.position.set(0, 2.55, isCompact ? 11.4 : 9.8);
    camera.lookAt(0, 1.82, 0);

    // Sculptural gallery lighting rig with tight raking directional shadows across pixel relief
    const hemiLight = new THREE.HemisphereLight(0xeef2f7, 0x10100e, 0.38);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffeedb, 1.9);
    keyLight.position.set(6.4, 5.8, 3.8);
    keyLight.target.position.set(0, 1.9, 0);
    scene.add(keyLight.target);
    if (!isCompact) {
      const shadowRes = isSoftwareGl ? 1024 : 2048;
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(shadowRes, shadowRes);
      keyLight.shadow.camera.near = 1.5;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -4.2;
      keyLight.shadow.camera.right = 4.2;
      keyLight.shadow.camera.top = 5.0;
      keyLight.shadow.camera.bottom = -2.2;
      keyLight.shadow.bias = -0.00035;
      keyLight.shadow.normalBias = 0.016;
      keyLight.shadow.radius = 2.2;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc2d2e6, 0.36);
    fillLight.position.set(-5.6, 2.8, 3.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xdce6f2, 1.28);
    rimLight.position.set(-5.5, 4.8, -4.4);
    scene.add(rimLight);

    // Warm copper-orange gallery rim highlight sculpting the 3D pixel profile in dark rooms
    const accentRimLight = new THREE.DirectionalLight(0xe47a35, 1.22);
    accentRimLight.position.set(5.8, 3.6, -2.5);
    scene.add(accentRimLight);

    // Architectural exhibition hall + ambient continuity particle field + central circular pedestal
    const room = createPerspectiveRoom();
    scene.add(room.group);

    const continuityField = createTransitionField(isCompact);
    scene.add(continuityField.group);

    // Central circular exhibition turntable rotating N × 360° smoothly between chapters
    const turntableGroup = new THREE.Group();
    turntableGroup.name = 'CentralExhibitionTurntable';
    scene.add(turntableGroup);

    const pedestal = createPedestal(maxAniso);
    pedestal.setTheme(true);
    turntableGroup.add(pedestal.group);

    // Chapter sculptures mapped to employer-first exhibition order:
    //   0: Intro (Portrait)
    //   1: About & Education (Beginning Sculpture)
    //   2: Technical Capabilities (Workstation)
    //   3: Experience & Research (AIonOS Neural Lattice + Speech Waveform)
    //   4: Explorations (6-Installation Futuristic Research Gallery)
    //   5: Featured Projects (Framed 3D Preview Archive)
    //   6: Contact (Restrained Portrait Callback)
    const portraitArt = createPortraitArtwork(isCompact);
    const beginningArt = createBeginningArtwork(maxAniso);
    const engineeringArt = createEngineeringArtwork(maxAniso);
    const aiArt = createAIArtwork(maxAniso);
    const explorationsArt = createExplorationsArtwork(maxAniso, isCompact);
    const interestsArt = createInterestsArtwork(maxAniso, isCompact);
    const projectWorlds = createProjectWorldsManager(maxAniso, isCompact);

    turntableGroup.add(portraitArt.group);
    turntableGroup.add(beginningArt.group);
    turntableGroup.add(engineeringArt.group);
    turntableGroup.add(aiArt.group);
    turntableGroup.add(explorationsArt.group);
    turntableGroup.add(interestsArt.group);
    turntableGroup.add(projectWorlds.galleryGroup);
    scene.add(projectWorlds.worldStageGroup);

    let lastChapter = -1;
    let displayedChapter = propsRef.current.activeChapter;
    let lastProject = -1;
    let lastEnteredProject: number | null = null;
    let lastHotspot: number | null = null;
    let lastExperience: ExperienceId | null = null;
    let lastExploration: number | null = null;
    let lastSkillCategory = -1;
    let darkBlend = CHAPTERS[propsRef.current.activeChapter]?.theme === 'light' ? 0 : 1;
    let worldBlend = propsRef.current.activeChapter === 5 && propsRef.current.enteredProject !== null ? 1 : 0;
    let introAssemble = propsRef.current.reducedMotion ? 1 : 0;
    let pedestalLift = propsRef.current.reducedMotion ? 0 : -0.65;
    let artworkReveal = propsRef.current.reducedMotion ? 1 : 0;
    let transitionPulse = 0;
    let smoothProgress = propsRef.current.scrollProgressRef.current;
    let prevSmoothProgress = smoothProgress;

    // Multi-turn 360° turntable spin state (supports brisk N × 360° skips & safe interruption)
    let turntableSpinActive = false;
    let turntableStartAngle = 0;
    let turntableDeltaAngle = 0;
    let turntableDuration = 1.28;
    let turntableElapsed = 0;
    let turntableSwapped = true;
    let turntableTargetChapter = propsRef.current.activeChapter;
    let lastTurntableAttr = '';

    // Smooth spherical camera orbit transition state (zero-GC, interrupt-safe)
    let orbitActive = false;
    let orbitElapsed = 0;
    let orbitDuration = 1.05;
    let lastOrbitKey = '';
    let lastOrbitAttr = '';
    let hasInitializedCamera = false;

    const getActiveGroup = (ch: number) => {
      switch (ch) {
        case 0:
        case 7:
          return portraitArt.group;
        case 1:
          return beginningArt.group;
        case 2:
          return engineeringArt.group;
        case 3:
          return aiArt.group;
        case 4:
          return explorationsArt.group;
        case 5:
          return projectWorlds.galleryGroup;
        case 6:
          return interestsArt.group;
        default:
          return portraitArt.group;
      }
    };

    const applyChapterVisibility = (
      ch: number,
      proj: number,
      entered: number | null,
      hotspot: number | null,
      expIdx: number | null,
      animateEntrance = true
    ) => {
      const cfg = CHAPTERS[ch] || CHAPTERS[0];
      const changedDisplayed = ch !== displayedChapter;
      const changedProject = proj !== lastProject;
      const inWorld = ch === 5 && entered !== null;

      portraitArt.group.visible = ch === 0 || ch === 7;
      portraitArt.setContactMode(ch === 7);
      beginningArt.group.visible = ch === 1;
      engineeringArt.group.visible = ch === 2;
      if (ch === 2) {
        engineeringArt.setActiveCategory(propsRef.current.activeSkillCategory);
        lastSkillCategory = propsRef.current.activeSkillCategory;
      }
      aiArt.group.visible = ch === 3;
      aiArt.setActiveExperience(ch === 3 ? propsRef.current.activeExperience : null);
      lastExperience = propsRef.current.activeExperience;
      explorationsArt.group.visible = ch === 4;
      explorationsArt.setActiveExploration(ch === 4 ? expIdx : null);
      interestsArt.group.visible = ch === 6;
      if (ch === 6) {
        interestsArt.setHoveredPhotoId(propsRef.current.hoveredPhotoId);
        interestsArt.setFocusedPhotoId(propsRef.current.focusedPhotoId);
      }
      projectWorlds.galleryGroup.visible = ch === 5 && !inWorld;
      pedestal.titlePivot.visible =
        !(ch === 4 && expIdx !== null) &&
        !(ch === 6 && propsRef.current.focusedPhotoId !== null) &&
        !inWorld;

      const expPedestalTitle =
        propsRef.current.activeExperience === 'cv-2025'
          ? '2025 VISION'
          : propsRef.current.activeExperience === 'speech-2026'
          ? '2026 SPEECH'
          : cfg.pedestalText;
      const title =
        ch === 5
          ? PROJECTS[proj]?.pedestalTitle ?? cfg.pedestalText
          : ch === 3
          ? expPedestalTitle
          : cfg.pedestalText;
      let swingDir: 1 | -1 | 0 = 0;
      if (animateEntrance && !propsRef.current.reducedMotion && displayedChapter !== -1) {
        if (changedDisplayed) {
          swingDir = ch > displayedChapter ? 1 : -1;
        } else if (changedProject && ch === 5 && !inWorld) {
          swingDir = proj > lastProject ? 1 : -1;
        }
      }

      pedestal.setTitle(title, cfg.theme === 'dark', swingDir, cfg.titleHeightScale ?? 1);
      projectWorlds.setActiveProject(proj);
      projectWorlds.setEnteredProject(inWorld ? entered : null);
      projectWorlds.setActiveHotspot(inWorld ? hotspot : null);

      displayedChapter = ch;
      lastChapter = ch;
      lastProject = proj;
      lastEnteredProject = entered;
      lastHotspot = hotspot;
      lastExploration = expIdx;
    };

    // Pointer tracking + raycasting for physical 3D pedestal letters & portrait pixel physics
    let pointerX = 0;
    let pointerY = 0;
    let prevPointerX = 0;
    let pointerActive = false;
    let smoothPX = 0;
    let smoothPY = 0;
    let lastHoveredLetter: THREE.Object3D | null = null;
    let lastDeformedAttr: string | null = null;
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    let paintActive = false;
    const paintNDC = new THREE.Vector2();

    const updatePaintNDCFromClient = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      paintNDC.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      paintActive = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        updatePaintNDCFromClient(e.clientX, e.clientY);
      }
      if (isCompact) return; // avoid spurious hover shifts on touch devices
      const nextPX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const nextPY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      const pointerDirX = nextPX - prevPointerX;
      prevPointerX = nextPX;
      pointerX = nextPX;
      pointerY = nextPY;
      pointerActive = true;
      pointerNDC.set(pointerX, pointerY);

      if (explorationsArt.group.visible) {
        raycaster.setFromCamera(pointerNDC, camera);
        const expHits = raycaster.intersectObjects(explorationsArt.hitTargets, false);
        if (expHits.length > 0) {
          renderer.domElement.style.cursor = 'pointer';
        } else if (pedestal.titlePivot.visible) {
          const letterHits = raycaster.intersectObjects(pedestal.letterMeshes, false);
          renderer.domElement.style.cursor = letterHits.length > 0 ? 'pointer' : 'default';
        } else {
          renderer.domElement.style.cursor = 'default';
        }
      } else if (aiArt.group.visible) {
        raycaster.setFromCamera(pointerNDC, camera);
        const aiHits = raycaster.intersectObjects(aiArt.hitTargets, false);
        if (aiHits.length > 0) {
          renderer.domElement.style.cursor = 'pointer';
        } else if (pedestal.titlePivot.visible) {
          const letterHits = raycaster.intersectObjects(pedestal.letterMeshes, false);
          renderer.domElement.style.cursor = letterHits.length > 0 ? 'pointer' : 'default';
        } else {
          renderer.domElement.style.cursor = 'default';
        }
      } else if (engineeringArt.group.visible) {
        raycaster.setFromCamera(pointerNDC, camera);
        const nodeHits = raycaster.intersectObjects(engineeringArt.hitTargets, false);
        if (nodeHits.length > 0) {
          renderer.domElement.style.cursor = 'pointer';
        } else if (pedestal.titlePivot.visible) {
          const letterHits = raycaster.intersectObjects(pedestal.letterMeshes, false);
          renderer.domElement.style.cursor = letterHits.length > 0 ? 'pointer' : 'default';
        } else {
          renderer.domElement.style.cursor = 'default';
        }
      } else if (propsRef.current.activeChapter === 5) {
        raycaster.setFromCamera(pointerNDC, camera);
        if (propsRef.current.enteredProject !== null) {
          const hotHits = raycaster.intersectObjects(projectWorlds.getActiveHotspotTargets(), false);
          renderer.domElement.style.cursor = hotHits.length > 0 ? 'pointer' : 'default';
        } else {
          const portalHits = raycaster.intersectObjects(projectWorlds.portalTargets, false);
          if (portalHits.length > 0) {
            renderer.domElement.style.cursor = 'pointer';
          } else if (pedestal.titlePivot.visible) {
            const letterHits = raycaster.intersectObjects(pedestal.letterMeshes, false);
            renderer.domElement.style.cursor = letterHits.length > 0 ? 'pointer' : 'default';
          } else {
            renderer.domElement.style.cursor = 'default';
          }
        }
      } else if (interestsArt.group.visible) {
        raycaster.setFromCamera(pointerNDC, camera);
        const photoHits = raycaster.intersectObjects(interestsArt.hitTargets, false);
        if (photoHits.length > 0) {
          const hitId = photoHits[0].object.userData.photoId as string | undefined;
          renderer.domElement.style.cursor = 'pointer';
          if (hitId && propsRef.current.hoveredPhotoId !== hitId) {
            propsRef.current.onHoverPhoto(hitId);
          }
        } else {
          if (propsRef.current.hoveredPhotoId !== null) {
            propsRef.current.onHoverPhoto(null);
          }
          if (pedestal.titlePivot.visible) {
            const letterHits = raycaster.intersectObjects(pedestal.letterMeshes, false);
            renderer.domElement.style.cursor = letterHits.length > 0 ? 'pointer' : 'default';
          } else {
            renderer.domElement.style.cursor = 'default';
          }
        }
      } else if (pedestal.titlePivot.visible && !propsRef.current.reducedMotion) {
        raycaster.setFromCamera(pointerNDC, camera);
        const letterHits = raycaster.intersectObjects(pedestal.letterMeshes, false);
        if (letterHits.length > 0) {
          const hitObj = letterHits[0].object;
          renderer.domElement.style.cursor = 'pointer';
          if (hitObj !== lastHoveredLetter) {
            lastHoveredLetter = hitObj;
            pedestal.nudgeLetter(hitObj, 0.72, Math.sign(pointerDirX) || 0);
          }
        } else {
          lastHoveredLetter = null;
          renderer.domElement.style.cursor = 'default';
        }
      }
    };

    const onPointerLeave = () => {
      pointerActive = false;
      paintActive = false;
      lastHoveredLetter = null;
      renderer.domElement.style.cursor = 'default';
    };

    const onTouchPaint = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) {
        updatePaintNDCFromClient(t.clientX, t.clientY);
      }
    };

    const onTouchPaintEnd = () => {
      paintActive = false;
    };

    const onWindowPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, nav, header, aside, [role="tab"], [role="dialog"]')) {
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointerNDC, camera);

      // Direct 3D installation click selection inside Explorations gallery
      if (explorationsArt.group.visible) {
        const expHits = raycaster.intersectObjects(explorationsArt.hitTargets, false);
        if (expHits.length > 0) {
          const hitIdx = expHits[0].object.userData.explorationIndex;
          if (typeof hitIdx === 'number') {
            propsRef.current.onSelectExploration(hitIdx);
            return;
          }
        }
      }

      // Direct 3D installation click selection inside Experience (2025 CV / 2026 Speech AI)
      if (aiArt.group.visible) {
        const aiHits = raycaster.intersectObjects(aiArt.hitTargets, false);
        if (aiHits.length > 0) {
          const hitExpId = aiHits[0].object.userData.experienceId as ExperienceId | undefined;
          if (hitExpId) {
            propsRef.current.onSelectExperience(
              propsRef.current.activeExperience === hitExpId ? null : hitExpId
            );
            return;
          }
        }
      }

      // Direct 3D node click selection inside Skills command centre
      if (engineeringArt.group.visible) {
        const nodeHits = raycaster.intersectObjects(engineeringArt.hitTargets, false);
        if (nodeHits.length > 0) {
          const catIdx = nodeHits[0].object.userData.skillCategoryIndex;
          if (typeof catIdx === 'number') {
            propsRef.current.onSelectSkillCategory(catIdx);
            return;
          }
        }
      }

      // Direct 3D portal entry & hotspot selection inside Project Worlds
      if (propsRef.current.activeChapter === 5) {
        if (propsRef.current.enteredProject !== null) {
          const hotHits = raycaster.intersectObjects(projectWorlds.getActiveHotspotTargets(), false);
          if (hotHits.length > 0) {
            const idx = hotHits[0].object.userData.hotspotIndex;
            if (typeof idx === 'number') {
              propsRef.current.onSelectHotspot(
                propsRef.current.activeHotspot === idx ? null : idx
              );
              return;
            }
          }
        } else {
          const portalHits = raycaster.intersectObjects(projectWorlds.portalTargets, false);
          if (portalHits.length > 0) {
            const enterIdx = portalHits[0].object.userData.enterProjectIndex;
            if (typeof enterIdx === 'number') {
              propsRef.current.onEnterProject(enterIdx);
              return;
            }
          }
        }
      }

      // Direct 3D photograph frame click zooms camera in/out inside Interests gallery
      if (interestsArt.group.visible) {
        const photoHits = raycaster.intersectObjects(interestsArt.hitTargets, false);
        if (photoHits.length > 0) {
          const hitId = photoHits[0].object.userData.photoId as string | undefined;
          if (hitId) {
            propsRef.current.onSelectPhoto(
              propsRef.current.focusedPhotoId === hitId ? null : hitId
            );
            return;
          }
        } else if (propsRef.current.focusedPhotoId !== null) {
          propsRef.current.onSelectPhoto(null);
          return;
        }
      }

      if (pedestal.titlePivot.visible) {
        const letterHits = raycaster.intersectObjects(pedestal.letterMeshes, false);
        if (letterHits.length > 0) {
          pedestal.nudgeLetter(letterHits[0].object, 1.32, (Math.random() - 0.5) * 1.4);
        }
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onWindowPointerDown);
    window.addEventListener('touchstart', onTouchPaint, { passive: true });
    window.addEventListener('touchmove', onTouchPaint, { passive: true });
    window.addEventListener('touchend', onTouchPaintEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchPaintEnd, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      isCompact = w < 768;
      camera.aspect = w / h;
      camera.fov = isCompact ? 46 : 38;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let isTabHidden = document.hidden;
    let prevTime = performance.now();
    const startTime = prevTime;
    let signaledReady = false;

    const onVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (!isTabHidden && !disposed) {
        prevTime = performance.now();
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || isTabHidden) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    applyChapterVisibility(
      propsRef.current.activeChapter,
      propsRef.current.activeProject,
      propsRef.current.enteredProject,
      propsRef.current.activeHotspot,
      propsRef.current.activeExploration,
      false
    );

    const tick = () => {
      if (disposed || isTabHidden) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      const elapsed = propsRef.current.reducedMotion ? 0.5 : (now - startTime) / 1000;

      const {
        activeChapter: ch,
        activeProject: proj,
        enteredProject: entProj,
        activeHotspot: hotIdx,
        activeExploration: expIdx,
        reducedMotion: rm,
        scrollProgressRef: sRef,
      } = propsRef.current;
      const cfg = CHAPTERS[ch] || CHAPTERS[0];

      if (ch !== lastChapter) {
        if (rm || isSoftwareGl || lastChapter === -1) {
          turntableSpinActive = false;
          turntableTargetChapter = ch;
          turntableSwapped = true;
          turntableGroup.rotation.y = 0;
          applyChapterVisibility(ch, proj, entProj, hotIdx, expIdx, !rm && !isSoftwareGl);
        } else {
          // Schedule N × 360° smooth turntable spin from current angle toward target chapter
          const referenceFrom = turntableSpinActive ? displayedChapter : lastChapter;
          const plan = computeTurntablePlan(referenceFrom, ch);
          if (plan) {
            turntableStartAngle = turntableGroup.rotation.y;
            turntableDeltaAngle = plan.deltaAngleRad;
            turntableDuration = plan.durationSec;
            turntableElapsed = 0;
            turntableSwapped = false;
            turntableTargetChapter = ch;
            turntableSpinActive = true;
            transitionPulse = 1;
            lastChapter = ch;
          } else {
            applyChapterVisibility(ch, proj, entProj, hotIdx, expIdx, true);
          }
        }
      } else if (
        proj !== lastProject ||
        entProj !== lastEnteredProject ||
        hotIdx !== lastHotspot ||
        expIdx !== lastExploration
      ) {
        if (!turntableSpinActive) {
          applyChapterVisibility(displayedChapter, proj, entProj, hotIdx, expIdx, true);
        }
      }

      if (displayedChapter === 2 && propsRef.current.activeSkillCategory !== lastSkillCategory) {
        engineeringArt.setActiveCategory(propsRef.current.activeSkillCategory);
        lastSkillCategory = propsRef.current.activeSkillCategory;
      }

      if (displayedChapter === 3 && propsRef.current.activeExperience !== lastExperience) {
        const nextExp = propsRef.current.activeExperience;
        aiArt.setActiveExperience(nextExp);
        lastExperience = nextExp;
        const expTitle =
          nextExp === 'cv-2025'
            ? '2025 VISION'
            : nextExp === 'speech-2026'
            ? '2026 SPEECH'
            : CHAPTERS[3].pedestalText;
        pedestal.setTitle(expTitle, false, nextExp === 'speech-2026' ? 1 : -1, CHAPTERS[3].titleHeightScale ?? 0.6);
      }

      // Advance multi-turn 360° turntable spin and swap artwork seamlessly at exact midpoint
      let spinScale = 1;
      let spinOffsetY = 0;
      if (turntableSpinActive) {
        turntableElapsed += dt;
        const rawT = Math.min(1, turntableElapsed / Math.max(0.001, turntableDuration));
        const sample = evaluateTurntableSpin(turntableStartAngle, turntableDeltaAngle, rawT);
        turntableGroup.rotation.y = sample.angleRad;
        spinScale = sample.artworkScale;
        spinOffsetY = sample.artworkOffsetY;

        if (sample.swapped && !turntableSwapped) {
          turntableSwapped = true;
          applyChapterVisibility(turntableTargetChapter, proj, entProj, hotIdx, expIdx, true);
          artworkReveal = 1;
        }
        if (sample.done) {
          turntableSpinActive = false;
          // Normalize back cleanly modulo 2π so float precision stays crisp over long sessions
          turntableGroup.rotation.y = 0;
          if (!turntableSwapped) {
            turntableSwapped = true;
            applyChapterVisibility(turntableTargetChapter, proj, entProj, hotIdx, expIdx, true);
          }
        }
      }

      const turntableDeg = Math.round(THREE.MathUtils.radToDeg(turntableGroup.rotation.y));
      const ttAttr = `${turntableDeg}:${displayedChapter}:${turntableSpinActive ? 1 : 0}`;
      if (ttAttr !== lastTurntableAttr) {
        lastTurntableAttr = ttAttr;
        renderer.domElement.setAttribute('data-turntable-deg', String(turntableDeg));
        renderer.domElement.setAttribute('data-turntable-chapter', String(displayedChapter));
        renderer.domElement.setAttribute('data-turntable-spinning', turntableSpinActive ? 'true' : 'false');
      }

      // Smooth continuous scroll progress driving spatial travel
      const targetProgress = sRef.current;
      smoothProgress =
        rm || isSoftwareGl ? targetProgress : damp(smoothProgress, targetProgress, 4.6, dt);
      const scrollVelocity = (smoothProgress - prevSmoothProgress) / Math.max(0.001, dt);
      prevSmoothProgress = smoothProgress;

      const chapterFloat = smoothProgress * (CHAPTERS.length - 1);
      const fracBetween = chapterFloat - Math.floor(chapterFloat);
      const corridorArc = Math.sin(fracBetween * Math.PI);

      if (rm || isSoftwareGl) {
        introAssemble = 1;
        pedestalLift = 0;
        artworkReveal = 1;
        transitionPulse = 0;
      } else {
        introAssemble = Math.min(1, introAssemble + dt * 0.78);
        pedestalLift = damp(pedestalLift, 0, 3.6, dt);
        artworkReveal = damp(artworkReveal, 1, 3.8, dt);
        transitionPulse = damp(transitionPulse, 0, 2.8, dt);
      }

      portraitArt.setAssemble(introAssemble);
      turntableGroup.position.y = pedestalLift;

      // Smooth entered project world transition blend (0 = gallery, 1 = bespoke world)
      const targetWorldBlend = ch === 5 && entProj !== null ? 1 : 0;
      worldBlend =
        isSoftwareGl || rm ? targetWorldBlend : damp(worldBlend, targetWorldBlend, 3.6, dt);
      const wb = computeWorldTransitionBlend(worldBlend);
      const activeWorldCfg = ch === 5 && entProj !== null ? PROJECTS[entProj] : null;

      room.group.visible = wb.exhibitionOpacity > 0.02;
      turntableGroup.visible = wb.exhibitionOpacity > 0.02;
      continuityField.group.visible = wb.exhibitionOpacity > 0.02;

      // Smooth alternating dark/light theme interpolation blended with world atmosphere
      const targetDark = cfg.theme === 'dark' ? 1 : 0;
      darkBlend = isSoftwareGl || rm ? targetDark : damp(darkBlend, targetDark, 3.4, dt);
      _targetColor.copy(LIGHT_BG).lerp(DARK_BG, darkBlend);

      if (activeWorldCfg && worldBlend > 0.01) {
        const at = activeWorldCfg.atmosphere;
        _worldBg.set(at.backgroundHex);
        _worldFog.set(at.fogHex);
        _worldHemiSky.set(at.hemiSky);
        _worldHemiGround.set(at.hemiGround);
        _worldKeyCol.set(at.keyColor);
        _worldFillCol.set(at.fillColor);
        _worldRimCol.set(at.rimColor);

        _targetColor.lerp(_worldBg, worldBlend);
        (scene.background as THREE.Color).copy(_targetColor);
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.copy(_targetColor).lerp(_worldFog, worldBlend);
        }
        hemiLight.color.copy(_baseHemiSky).lerp(_worldHemiSky, worldBlend);
        hemiLight.groundColor.copy(_baseHemiGround).lerp(_worldHemiGround, worldBlend);
        hemiLight.intensity = THREE.MathUtils.lerp(
          THREE.MathUtils.lerp(0.74, 0.34, darkBlend),
          at.hemiIntensity,
          worldBlend
        );
        keyLight.color.copy(_baseKeyCol).lerp(_worldKeyCol, worldBlend);
        keyLight.intensity = THREE.MathUtils.lerp(
          THREE.MathUtils.lerp(1.75, 1.92, darkBlend),
          at.keyIntensity,
          worldBlend
        );
        fillLight.color.copy(_baseFillCol).lerp(_worldFillCol, worldBlend);
        fillLight.intensity = THREE.MathUtils.lerp(0.36, at.fillIntensity, worldBlend);
        accentRimLight.color.copy(_baseRimCol).lerp(_worldRimCol, worldBlend);
        accentRimLight.intensity = THREE.MathUtils.lerp(1.24 * darkBlend, at.rimIntensity, worldBlend);
      } else {
        (scene.background as THREE.Color).copy(_targetColor);
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.copy(_targetColor);
        }
        hemiLight.color.copy(_baseHemiSky);
        hemiLight.groundColor.copy(_baseHemiGround);
        keyLight.color.copy(_baseKeyCol);
        fillLight.color.copy(_baseFillCol);
        accentRimLight.color.copy(_baseRimCol);
        hemiLight.intensity = THREE.MathUtils.lerp(0.74, 0.34, darkBlend);
        keyLight.intensity = THREE.MathUtils.lerp(1.75, 1.92, darkBlend);
        fillLight.intensity = 0.36;
        accentRimLight.intensity = 1.24 * darkBlend;
      }

      room.updateThemeBlend(darkBlend);
      pedestal.updateThemeBlend(darkBlend);
      continuityField.updateThemeBlend(darkBlend);
      continuityField.update(elapsed, transitionPulse, Math.max(-1.5, Math.min(1.5, scrollVelocity)));

      // Smooth pointer parallax (disabled on compact touch screens)
      smoothPX = rm || isCompact ? 0 : damp(smoothPX, pointerX, 4.8, dt);
      smoothPY = rm || isCompact ? 0 : damp(smoothPY, pointerY, 4.8, dt);

      // Cinematic per-chapter camera choreography (dedicated world & hotspot cameras inside Projects 2.0)
      const isNarrowPortrait = camera.aspect < 0.72;
      const mobileExtraZ = isNarrowPortrait ? (ch === 4 ? 8.2 : ch === 6 ? 6.6 : 6.8) : isCompact ? (ch === 6 ? 2.0 : 3.2) : 0;
      const mobileExtraY = isNarrowPortrait ? 0.95 : isCompact ? 0.55 : 0;
      if (scene.fog instanceof THREE.Fog) {
        if (activeWorldCfg && worldBlend > 0.01) {
          scene.fog.near =
            THREE.MathUtils.lerp(9.2, activeWorldCfg.atmosphere.fogNear, worldBlend) + mobileExtraZ;
          scene.fog.far =
            THREE.MathUtils.lerp(22, activeWorldCfg.atmosphere.fogFar, worldBlend) + mobileExtraZ;
        } else {
          scene.fog.near = (ch === 4 || ch === 6 ? 12.5 : 9.2) + mobileExtraZ;
          scene.fog.far = (ch === 4 || ch === 6 ? 28 : 22) + mobileExtraZ;
        }
      }

      let camX = 0;
      let camY = 0;
      let camZ = 0;
      let targetX = 0;
      let targetY = 0;
      let targetZ = 0;

      const focusedExp = ch === 4 && expIdx !== null ? EXPLORATIONS[expIdx] : null;
      const focusedPhotoIdNow = ch === 6 ? propsRef.current.focusedPhotoId : null;
      const focusedPhotoIdx = focusedPhotoIdNow
        ? PHOTOGRAPHS.findIndex((p) => p.id === focusedPhotoIdNow)
        : -1;
      const focusedPhoto = focusedPhotoIdx >= 0 ? PHOTOGRAPHS[focusedPhotoIdx] : null;
      if (activeWorldCfg) {
        const hotSpot =
          hotIdx !== null && activeWorldCfg.hotspots[hotIdx]
            ? activeWorldCfg.hotspots[hotIdx]
            : null;
        const pose = computeWorldCameraPose(
          activeWorldCfg.worldCamera,
          elapsed,
          isCompact,
          isNarrowPortrait,
          smoothPX,
          smoothPY,
          rm,
          hotSpot
        );
        camX = pose.position[0];
        camY = pose.position[1];
        camZ = pose.position[2];
        targetX = pose.target[0];
        targetY = pose.target[1];
        targetZ = pose.target[2];
      } else if (focusedExp) {
        const mobPull = isNarrowPortrait ? focusedExp.mobilePullback : isCompact ? 1.0 : 0;
        camX = focusedExp.focusCamera[0] + smoothPX * (isCompact ? 0 : 0.16);
        camY = focusedExp.focusCamera[1] + (isNarrowPortrait ? 0.35 : 0) + smoothPY * (isCompact ? 0 : 0.08);
        camZ = focusedExp.focusCamera[2] + mobPull;
        targetX = focusedExp.focusTarget[0];
        targetY = focusedExp.focusTarget[1] + (isCompact ? 0.15 : 0);
        targetZ = focusedExp.focusTarget[2];
      } else if (focusedPhoto) {
        const layout = getPhotoGalleryLayout(focusedPhoto.id, focusedPhotoIdx);
        const pose = computePhotoFocusCameraPose({
          layout,
          photoWidth: focusedPhoto.width,
          photoHeight: focusedPhoto.height,
          fovDeg: camera.fov,
          aspect: camera.aspect,
          isCompact,
        });
        camX = pose.position[0];
        camY = pose.position[1];
        camZ = pose.position[2];
        targetX = pose.target[0];
        targetY = pose.target[1];
        targetZ = pose.target[2];
      } else {
        const orbitAmp = rm || isCompact ? 0 : cfg.orbitAmplitude;
        const orbitAngle = Math.sin(elapsed * 0.24) * orbitAmp;
        const projOffset = ch === 5 ? PROJECTS[proj]?.cameraOffset ?? [0, 0, 0] : [0, 0, 0];

        const baseX = cfg.cameraPosition[0] + projOffset[0];
        const baseY = cfg.cameraPosition[1] + projOffset[1];
        const baseZ = cfg.cameraPosition[2] + projOffset[2];

        const radius = Math.hypot(baseX, baseZ);
        const baseAzimuth = Math.atan2(baseX, baseZ) + orbitAngle;

        camX = Math.sin(baseAzimuth) * radius + smoothPX * (isCompact ? 0 : 0.36);
        camY =
          baseY +
          mobileExtraY +
          smoothPY * (isCompact ? 0 : 0.16) +
          (rm ? 0 : corridorArc * 0.24);
        camZ =
          Math.cos(baseAzimuth) * radius +
          mobileExtraZ +
          (rm ? 0 : corridorArc * 0.65);

        targetX = cfg.cameraTarget[0] + projOffset[0] * 0.22;
        targetY = cfg.cameraTarget[1] + (isCompact ? 0.6 : 0);
        targetZ = cfg.cameraTarget[2];
      }

      const orbitKey = `${ch}|${
        ch === 3
          ? propsRef.current.activeExperience ?? 'ov'
          : ch === 4
          ? expIdx ?? 'ov'
          : ch === 5
          ? `${entProj ?? 'g'}:${proj}:${hotIdx ?? 'ov'}`
          : ch === 6
          ? focusedPhoto?.id ?? 'ov'
          : ''
      }`;

      if (isSoftwareGl || rm || !hasInitializedCamera) {
        camera.position.set(camX, camY, camZ);
        _camTarget.set(targetX, targetY, targetZ);
        orbitActive = false;
        lastOrbitKey = orbitKey;
        hasInitializedCamera = true;
      } else {
        if (orbitKey !== lastOrbitKey) {
          // Capture exact live pose so mid-orbit retargeting never pops or snaps
          _orbitStart.posX = camera.position.x;
          _orbitStart.posY = camera.position.y;
          _orbitStart.posZ = camera.position.z;
          _orbitStart.targetX = _camTarget.x;
          _orbitStart.targetY = _camTarget.y;
          _orbitStart.targetZ = _camTarget.z;

          const startAz = Math.atan2(
            _orbitStart.posX - _orbitStart.targetX,
            _orbitStart.posZ - _orbitStart.targetZ
          );
          const endAz = Math.atan2(camX - targetX, camZ - targetZ);
          const angDelta = shortestAngleDelta(startAz, endAz);
          const dist = Math.hypot(
            camX - _orbitStart.posX,
            camY - _orbitStart.posY,
            camZ - _orbitStart.posZ
          );

          orbitDuration = computeCameraOrbitDuration(angDelta, dist);
          orbitElapsed = 0;
          orbitActive = true;
          lastOrbitKey = orbitKey;
        }

        if (orbitActive) {
          orbitElapsed += dt;
          const rawT = Math.min(1, orbitElapsed / Math.max(0.001, orbitDuration));
          evaluateCameraOrbitInto(
            _orbitStart,
            camX,
            camY,
            camZ,
            targetX,
            targetY,
            targetZ,
            rawT,
            _orbitOut
          );
          camera.position.set(_orbitOut.posX, _orbitOut.posY, _orbitOut.posZ);
          _camTarget.set(_orbitOut.targetX, _orbitOut.targetY, _orbitOut.targetZ);
          if (_orbitOut.done) {
            orbitActive = false;
          }
        } else {
          // Settled room tracking (smooth ambient parallax & subtle breathing)
          const camLambda = activeWorldCfg ? 3.8 : focusedExp ? 4.2 : 3.2;
          camera.position.x = damp(camera.position.x, camX, camLambda, dt);
          camera.position.y = damp(camera.position.y, camY, camLambda, dt);
          camera.position.z = damp(camera.position.z, camZ, camLambda, dt);
          _camTarget.x = damp(_camTarget.x, targetX, 3.8, dt);
          _camTarget.y = damp(_camTarget.y, targetY, 3.8, dt);
          _camTarget.z = damp(_camTarget.z, targetZ, 3.8, dt);
        }
      }
      camera.lookAt(_camTarget);

      const orbitAttr = orbitActive ? 'true' : 'false';
      if (orbitAttr !== lastOrbitAttr) {
        lastOrbitAttr = orbitAttr;
        renderer.domElement.setAttribute('data-camera-orbiting', orbitAttr);
      }

      // Gentle pedestal base yaw coupled with scroll glide + carousel swing spring
      const scrollYaw = rm || isCompact ? 0 : (fracBetween - 0.5) * 0.14;
      const targetPedYaw =
        cfg.pedestalRotationY +
        scrollYaw * corridorArc +
        (rm || isCompact ? 0 : Math.sin(elapsed * 0.18) * 0.015);
      pedestal.setTargetRotationY(targetPedYaw);
      pedestal.updatePhysics(
        dt,
        elapsed,
        rm,
        !rm && !isSoftwareGl && !isCompact && (displayedChapter === 0 || displayedChapter === 7)
      );

      // Smooth turntable-coupled sculpture reveal & swap breath
      const activeGroup = getActiveGroup(displayedChapter);
      const easedReveal = 1 - Math.pow(1 - artworkReveal, 3);
      const baseRevealScale = 0.94 + 0.06 * easedReveal;
      const s = baseRevealScale * spinScale;
      activeGroup.scale.setScalar(s);
      activeGroup.position.y = (1 - easedReveal) * -0.2 + spinOffsetY;

      if (portraitArt.group.visible) {
        let activeRay: THREE.Ray | null = null;
        if (paintActive && !rm) {
          raycaster.setFromCamera(paintNDC, camera);
          activeRay = raycaster.ray;
        }
        portraitArt.setHoveredContact(
          portraitArt.contactOrbitGroup.visible ? propsRef.current.hoveredContactId : null
        );
        portraitArt.update(elapsed, smoothPX, smoothPY, dt, activeRay);
        const defState = portraitArt.isDeformed() ? 'true' : 'false';
        if (defState !== lastDeformedAttr) {
          lastDeformedAttr = defState;
          renderer.domElement.setAttribute('data-bust-deformed', defState);
        }

        // Sync native clickable <a> hitboxes directly over the 4 floating 3D Contact buttons
        if (portraitArt.contactOrbitGroup.visible) {
          const vw = container.clientWidth || window.innerWidth;
          const vh = container.clientHeight || window.innerHeight;
          camera.updateMatrixWorld();
          camera.matrixWorld.extractBasis(_camRight, _anchorEdge, _anchorCenter);
          portraitArt.contactOrbitGroup.updateWorldMatrix(true, true);

          for (let i = 0; i < portraitArt.contactAnchors.length; i++) {
            const anchor = portraitArt.contactAnchors[i];
            const el = contactLinkRefs.current[anchor.id];
            if (!el) continue;

            anchor.mesh.getWorldPosition(_anchorCenter);
            const worldHalf = 0.34 * anchor.mesh.scale.x * activeGroup.scale.x;
            _anchorEdge.copy(_anchorCenter).addScaledVector(_camRight, worldHalf);

            _anchorCenter.project(camera);
            _anchorEdge.project(camera);

            const inFront = _anchorCenter.z >= -1 && _anchorCenter.z <= 1;
            const sx = (_anchorCenter.x * 0.5 + 0.5) * vw;
            const sy = (-_anchorCenter.y * 0.5 + 0.5) * vh;
            const ex = (_anchorEdge.x * 0.5 + 0.5) * vw;
            const ey = (-_anchorEdge.y * 0.5 + 0.5) * vh;
            const sidePx = Math.max(48, Math.round(Math.hypot(ex - sx, ey - sy) * 2));

            if (inFront) {
              el.style.width = `${sidePx}px`;
              el.style.height = `${sidePx}px`;
              el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
              el.style.pointerEvents = 'auto';
              el.style.visibility = 'visible';
            } else {
              el.style.pointerEvents = 'none';
              el.style.visibility = 'hidden';
            }
          }
        }
      }
      if (beginningArt.group.visible) beginningArt.update(elapsed, smoothPX, smoothPY);
      if (engineeringArt.group.visible) engineeringArt.update(elapsed, smoothPX, smoothPY);
      if (aiArt.group.visible) {
        aiArt.updateTimed(elapsed, smoothPX, smoothPY, dt, isSoftwareGl || rm);
      }
      if (explorationsArt.group.visible) {
        explorationsArt.updateTimed(elapsed, smoothPX, smoothPY, dt, isSoftwareGl || rm);
      }
      if (interestsArt.group.visible) {
        interestsArt.setHoveredPhotoId(propsRef.current.hoveredPhotoId);
        interestsArt.setFocusedPhotoId(focusedPhoto ? focusedPhoto.id : null);
        interestsArt.updateTimed(elapsed, smoothPX, smoothPY, dt, isSoftwareGl || rm);
        pedestal.titlePivot.visible = !focusedPhoto;
      }
      projectWorlds.worldStageGroup.scale.setScalar(wb.worldScale);
      projectWorlds.worldStageGroup.position.y = wb.worldLiftY;
      projectWorlds.update(elapsed, dt, worldBlend, smoothPX, smoothPY, rm);

      renderer.render(scene, camera);

      if (!signaledReady) {
        signaledReady = true;
        propsRef.current.onReady();
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onWindowPointerDown);
      window.removeEventListener('touchstart', onTouchPaint);
      window.removeEventListener('touchmove', onTouchPaint);
      window.removeEventListener('touchend', onTouchPaintEnd);
      window.removeEventListener('touchcancel', onTouchPaintEnd);
      window.removeEventListener('blur', onPointerLeave);
      document.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      room.dispose();
      continuityField.dispose();
      pedestal.dispose();
      portraitArt.dispose();
      beginningArt.dispose();
      engineeringArt.dispose();
      aiArt.dispose();
      explorationsArt.dispose();
      interestsArt.dispose();
      projectWorlds.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#080808] p-8 text-center text-[#F5F5F5]">
        <div className="max-w-md space-y-3">
          <h2 className="font-display text-4xl tracking-wide">ABHISHEK YADAV</h2>
          <p className="text-sm text-[#999999]">
            WebGL is unavailable in this browser context. All experience notes, projects, resume download, and contact links remain accessible.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        ref={mountRef}
        className="fixed inset-0 z-0 h-full w-full overflow-hidden"
        aria-label="Interactive 3D exhibition scene"
      />
      {activeChapter === 7 && (
        <div
          className="pointer-events-none fixed inset-0 z-[25]"
          aria-label="Floating contact links"
        >
          {PERSONAL.contactLinks.map((link) => {
            const isExternal = link.href.startsWith('http');
            const isResume = link.id === 'resume';
            const title = isResume
              ? 'Download Resume (PDF)'
              : link.id === 'email'
              ? `Email ${EMAIL_ADDRESS}`
              : `Open ${link.label}`;
            return (
              <a
                key={link.id}
                ref={(el) => {
                  contactLinkRefs.current[link.id] = el;
                }}
                href={link.href}
                target={isExternal || isResume ? '_blank' : undefined}
                rel={isExternal || isResume ? 'noreferrer' : undefined}
                download={isResume ? 'Abhishek_Yadav_Resume.pdf' : undefined}
                aria-label={title}
                title={title}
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
                  const glowEl = contactGlowRefs.current[link.id];
                  if (glowEl && !reducedMotion) {
                    gsap.to(glowEl, { scale: 1.02, duration: 0.12, ease: 'power2.out' });
                  }
                }}
                onPointerUp={() => {
                  const glowEl = contactGlowRefs.current[link.id];
                  if (glowEl && !reducedMotion && hoveredContactId === link.id) {
                    gsap.to(glowEl, { scale: 1.14, duration: 0.22, ease: 'back.out(2)' });
                  }
                }}
                onClick={() => {
                  playContactClickSound(link.id, contactSoundEnabled);
                }}
                style={{ visibility: 'hidden' }}
                className="group fixed left-0 top-0 block cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E47A35]"
              >
                <span
                  ref={(el) => {
                    contactGlowRefs.current[link.id] = el;
                  }}
                  aria-hidden="true"
                  style={{ opacity: 0, transform: 'scale(0.94)' }}
                  className="pointer-events-none absolute -inset-2 rounded-[2px] will-change-transform"
                >
                  <span className="absolute left-0 top-0 h-3.5 w-3.5 border-l-2 border-t-2 border-[#E47A35]" />
                  <span className="absolute right-0 top-0 h-3.5 w-3.5 border-r-2 border-t-2 border-[#E47A35]" />
                  <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#E47A35]" />
                  <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-[#E47A35]" />
                </span>
                <span className="sr-only">{title}</span>
              </a>
            );
          })}
        </div>
      )}
    </>
  );
}
