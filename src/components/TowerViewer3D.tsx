import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass, Flame, RotateCcw, Sun, Wind } from 'lucide-react';
import { DesignOption, Stage1Params, Stage2Params } from '../types/explorer';
import { sampleSwissThermalColor } from '../utils/axes';

interface TowerViewer3DProps {
  option: DesignOption | null;
  isCompared: boolean;
  onToggleCompare: (id: string) => void;
}

function createChamferedRectShape(w: number, d: number, chamfer: number): THREE.Shape {
  const hw = w / 2;
  const hd = d / 2;
  const c = Math.min(chamfer, hw * 0.45, hd * 0.45);
  const shape = new THREE.Shape();
  if (c <= 0.1) {
    shape.moveTo(-hw, -hd);
    shape.lineTo(hw, -hd);
    shape.lineTo(hw, hd);
    shape.lineTo(-hw, hd);
    shape.closePath();
    return shape;
  }
  shape.moveTo(-hw + c, -hd);
  shape.lineTo(hw - c, -hd);
  shape.lineTo(hw, -hd + c);
  shape.lineTo(hw, hd - c);
  shape.lineTo(hw - c, hd);
  shape.lineTo(-hw + c, hd);
  shape.lineTo(-hw, hd - c);
  shape.lineTo(-hw, -hd + c);
  shape.closePath();
  return shape;
}

function solarColor(val: number): THREE.Color {
  const t = (val - 680) / (1550 - 680);
  return new THREE.Color(sampleSwissThermalColor(t));
}

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).geometry) {
      (child as THREE.Mesh).geometry.dispose();
    }
    const mat = (child as THREE.Mesh).material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}

export const TowerViewer3D: React.FC<TowerViewer3DProps> = ({
  option,
  isCompared,
  onToggleCompare,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [solarHeatmap, setSolarHeatmap] = useState<boolean>(true);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F4F5F6');

    const w = Math.max(280, container.clientWidth);
    const h = Math.max(240, container.clientHeight);

    const camera = new THREE.PerspectiveCamera(36, w / h, 1, 1400);
    camera.position.set(-225, 195, 255);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 78, 0);
    controls.minDistance = 80;
    controls.maxDistance = 560;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();
    controlsRef.current = controls;

    // Lighting (clean Swiss studio daylight)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd8dde2, 0.95);
    hemiLight.position.set(0, 220, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight.position.set(-120, 180, 110);
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xeef4f8, 0.35);
    fillLight.position.set(140, 80, -90);
    scene.add(fillLight);

    // Site Context Group (static)
    const siteGroup = new THREE.Group();

    // Ground plane + subtle architectural grid
    const gridHelper = new THREE.GridHelper(240, 24, 0xcccccc, 0xe2e5e8);
    gridHelper.position.y = -0.1;
    siteGroup.add(gridHelper);

    // 70m x 90m Thu Thiem Plot Boundary
    const plotGeo = new THREE.PlaneGeometry(70, 90);
    const plotMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    });
    const plotMesh = new THREE.Mesh(plotGeo, plotMat);
    plotMesh.rotation.x = -Math.PI / 2;
    plotMesh.position.y = 0.02;
    siteGroup.add(plotMesh);

    const plotEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(70, 0.4, 90));
    const plotOutline = new THREE.LineSegments(
      plotEdges,
      new THREE.LineBasicMaterial({ color: 0x003453 })
    );
    plotOutline.position.y = 0.2;
    siteGroup.add(plotOutline);

    // Saigon River band to W/SW (-X / +Z side)
    const riverGeo = new THREE.PlaneGeometry(44, 210);
    const riverMat = new THREE.MeshBasicMaterial({
      color: 0x5a7d95,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    });
    const riverMesh = new THREE.Mesh(riverGeo, riverMat);
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.rotation.z = -0.35;
    riverMesh.position.set(-72, 0.01, 22);
    siteGroup.add(riverMesh);

    // River Direction Arrow (W/SW)
    const riverDir = new THREE.Vector3(-0.88, 0, 0.47).normalize();
    const riverArrow = new THREE.ArrowHelper(
      riverDir,
      new THREE.Vector3(-38, 1.5, 16),
      26,
      0x003453,
      6,
      3.5
    );
    siteGroup.add(riverArrow);

    // North Arrow (-Z is North)
    const northArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, -1),
      new THREE.Vector3(48, 1.5, -36),
      22,
      0x000000,
      6,
      3.5
    );
    siteGroup.add(northArrow);

    // SE Prevailing Wind Arrows (from +X, +Z blowing NW)
    const windDir = new THREE.Vector3(-0.7, 0, -0.7).normalize();
    [-16, 0, 16].forEach((offset) => {
      const windArrow = new THREE.ArrowHelper(
        windDir,
        new THREE.Vector3(58 + offset * 0.5, 2.0, 52 - offset * 0.5),
        20,
        0x2e7d5b,
        5,
        3
      );
      siteGroup.add(windArrow);
    });

    scene.add(siteGroup);

    // Dynamic Tower Model Group
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = Math.max(240, Math.floor(entry.contentRect.width));
        const nh = Math.max(220, Math.floor(entry.contentRect.height));
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.dispose();
      disposeObject(scene);
      renderer.dispose();
    };
  }, []);

  // Rebuild parametric tower geometry whenever option or heatmap toggle changes
  useEffect(() => {
    const group = modelGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      disposeObject(child);
    }

    if (!option) return;

    const g = option.geometry;
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x262626,
      transparent: true,
      opacity: 0.45,
    });

    // 1. PODIUM
    const podiumGroup = new THREE.Group();
    const podiumMat = new THREE.MeshStandardMaterial({
      color: 0xe6e8eb,
      roughness: 0.82,
      metalness: 0.05,
    });

    if (g.podium_stepped) {
      // Two stepped podium blocks with a central SE-NW wind passage breezeway
      const halfW = g.podium_width_m * 0.43;
      const d = g.podium_depth_m;
      const h1 = g.podium_height_m;
      const h2 = g.podium_height_m * 0.65;

      const leftGeo = new THREE.BoxGeometry(halfW, h1, d * 0.92);
      const leftMesh = new THREE.Mesh(leftGeo, podiumMat);
      leftMesh.position.set(-g.podium_width_m * 0.28, h1 / 2, -d * 0.04);
      leftMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(leftGeo), edgeMat));
      podiumGroup.add(leftMesh);

      const rightGeo = new THREE.BoxGeometry(halfW, h2, d * 0.88);
      const rightMesh = new THREE.Mesh(rightGeo, podiumMat);
      rightMesh.position.set(g.podium_width_m * 0.28, h2 / 2, d * 0.05);
      rightMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(rightGeo), edgeMat));
      podiumGroup.add(rightMesh);

      // Green roof terrace on stepped podium
      const greenMat = new THREE.MeshStandardMaterial({ color: 0x2e7d5b, roughness: 0.9 });
      const greenGeo = new THREE.BoxGeometry(halfW * 0.85, 0.5, d * 0.78);
      const greenMesh = new THREE.Mesh(greenGeo, greenMat);
      greenMesh.position.set(g.podium_width_m * 0.28, h2 + 0.25, d * 0.05);
      podiumGroup.add(greenMesh);
    } else {
      const podGeo = new THREE.BoxGeometry(g.podium_width_m, g.podium_height_m, g.podium_depth_m);
      const podMesh = new THREE.Mesh(podGeo, podiumMat);
      podMesh.position.y = g.podium_height_m / 2;
      podMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(podGeo), edgeMat));
      podiumGroup.add(podMesh);
    }
    group.add(podiumGroup);

    // 2. TOWER MASSING (Rotated by orientation_deg)
    const towerGroup = new THREE.Group();
    towerGroup.rotation.y = THREE.MathUtils.degToRad(-g.rotation_deg);

    const totalTowerH = g.tower_height_m;
    const baseY = g.podium_height_m;
    const tiers = g.taper_ratio < 0.99 ? 8 : 4;
    const tierH = totalTowerH / tiers;

    const avgSolar =
      (g.face_solar_kwh_m2.front_w +
        g.face_solar_kwh_m2.back_e +
        g.face_solar_kwh_m2.left_s +
        g.face_solar_kwh_m2.right_n) /
      4;

    const baseTowerColor = solarHeatmap ? solarColor(avgSolar) : new THREE.Color('#FFFFFF');
    const towerMat = new THREE.MeshStandardMaterial({
      color: baseTowerColor,
      roughness: 0.65,
      metalness: 0.08,
    });

    for (let i = 0; i < tiers; i++) {
      const t = i / Math.max(1, tiers - 1);
      const scale = 1 - (1 - g.taper_ratio) * t;
      const tw = g.tower_width_m * scale;
      const td = g.tower_depth_m * scale;
      const chamfer = g.chamfer_m * scale;

      const shape = createChamferedRectShape(tw, td, chamfer);
      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: tierH - 0.15,
        bevelEnabled: false,
      });
      // Rotate extrude so depth runs along +Y
      extrudeGeo.rotateX(-Math.PI / 2);

      const mesh = new THREE.Mesh(extrudeGeo, towerMat);
      mesh.position.y = baseY + i * tierH;
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(extrudeGeo, 20), edgeMat));
      towerGroup.add(mesh);
    }

    // 3. DIRECTIONAL SOLAR FACE OVERLAYS (or WWR Glazing Panels)
    const midScale = (1 + g.taper_ratio) / 2;
    const panelW = g.tower_width_m * midScale * 0.86;
    const panelD = g.tower_depth_m * midScale * 0.86;
    const halfW = (g.tower_width_m * midScale) / 2 + 0.25;
    const halfD = (g.tower_depth_m * midScale) / 2 + 0.25;

    const isLowE = (g.glazing_shgc ?? 0.58) <= 0.4;
    const glassBaseColor = isLowE ? '#003453' : '#5A7D95';

    const faces: Array<{
      key: keyof typeof g.face_solar_kwh_m2;
      pos: [number, number, number];
      rotY: number;
      width: number;
      wwr: number;
    }> = [
      {
        key: 'front_w',
        pos: [-halfW, baseY + totalTowerH / 2, 0],
        rotY: -Math.PI / 2,
        width: panelD,
        wwr: (g.wwr_river_pct ?? 45) / 100,
      },
      {
        key: 'back_e',
        pos: [halfW, baseY + totalTowerH / 2, 0],
        rotY: Math.PI / 2,
        width: panelD,
        wwr: (g.wwr_other_pct ?? 35) / 100,
      },
      {
        key: 'left_s',
        pos: [0, baseY + totalTowerH / 2, halfD],
        rotY: 0,
        width: panelW,
        wwr: (g.wwr_river_pct ?? 45) / 100,
      },
      {
        key: 'right_n',
        pos: [0, baseY + totalTowerH / 2, -halfD],
        rotY: Math.PI,
        width: panelW,
        wwr: (g.wwr_other_pct ?? 35) / 100,
      },
    ];

    faces.forEach((f) => {
      const solarVal = g.face_solar_kwh_m2[f.key];
      const fMat = new THREE.MeshStandardMaterial({
        color: solarHeatmap ? solarColor(solarVal) : new THREE.Color(glassBaseColor),
        roughness: solarHeatmap ? 0.55 : 0.22,
        metalness: solarHeatmap ? 0.05 : 0.35,
        transparent: true,
        opacity: solarHeatmap ? 0.88 : 0.78,
      });

      // Render horizontal glazing bands proportional to WWR
      const bandCount = Math.min(18, Math.max(8, Math.round(g.tower_floors / 2)));
      const bandSpacing = totalTowerH / bandCount;
      const bandH = bandSpacing * Math.max(0.25, Math.min(0.82, f.wwr));

      for (let b = 0; b < bandCount; b++) {
        const y = baseY + (b + 0.5) * bandSpacing;
        const t = (y - baseY) / totalTowerH;
        const s = 1 - (1 - g.taper_ratio) * t;
        const bw = f.width * (s / midScale);
        const offset = (f.rotY === 0 || f.rotY === Math.PI
          ? (g.tower_depth_m * s) / 2
          : (g.tower_width_m * s) / 2) + 0.28;

        const pGeo = new THREE.PlaneGeometry(bw, bandH);
        const pMesh = new THREE.Mesh(pGeo, fMat);
        if (f.key === 'front_w') pMesh.position.set(-offset, y, 0);
        if (f.key === 'back_e') pMesh.position.set(offset, y, 0);
        if (f.key === 'left_s') pMesh.position.set(0, y, offset);
        if (f.key === 'right_n') pMesh.position.set(0, y, -offset);
        pMesh.rotation.y = f.rotY;
        towerGroup.add(pMesh);
      }
    });

    // 4. SKY GARDENS (carved green recessed bands)
    if (g.sky_garden_levels && g.sky_garden_levels.length > 0) {
      const gardenMat = new THREE.MeshStandardMaterial({ color: 0x2e7d5b, roughness: 0.85 });
      const notchMat = new THREE.MeshStandardMaterial({ color: 0x1e2b33, roughness: 0.5 });

      g.sky_garden_levels.forEach((lvl) => {
        const frac = Math.max(0.15, Math.min(0.85, lvl / Math.max(1, g.tower_floors)));
        const y = baseY + frac * totalTowerH;
        const s = 1 - (1 - g.taper_ratio) * frac;
        const gw = g.tower_width_m * s + 0.7;
        const gd = g.tower_depth_m * s + 0.7;

        const notchGeo = new THREE.BoxGeometry(gw * 0.96, 4.4, gd * 0.96);
        const notchMesh = new THREE.Mesh(notchGeo, notchMat);
        notchMesh.position.y = y;
        towerGroup.add(notchMesh);

        const plantGeo = new THREE.BoxGeometry(gw, 1.4, gd);
        const plantMesh = new THREE.Mesh(plantGeo, gardenMat);
        plantMesh.position.y = y - 1.5;
        towerGroup.add(plantMesh);
      });
    }

    // 5. STAGE 2 EXTERNAL SHADING FINS / LOUVERS
    if (option.stage === 2 && g.shading_depth_m && g.shading_depth_m > 0.05) {
      const finDepth = g.shading_depth_m * 1.45; // slight architectural exaggeration for clear visibility
      const finMat = new THREE.MeshStandardMaterial({
        color: 0x262626,
        roughness: 0.5,
        metalness: 0.35,
      });

      const showHoriz =
        g.shading_type === 'Horizontal Fins' || g.shading_type === 'Egg-Crate Louvers';
      const showVert =
        g.shading_type === 'Vertical Fins' || g.shading_type === 'Egg-Crate Louvers';

      if (showHoriz) {
        const finLevels = 12;
        for (let i = 1; i < finLevels; i++) {
          const frac = i / finLevels;
          const y = baseY + frac * totalTowerH;
          const s = 1 - (1 - g.taper_ratio) * frac;
          const fw = g.tower_width_m * s + finDepth * 2;
          const fd = g.tower_depth_m * s + finDepth * 2;
          const finGeo = new THREE.BoxGeometry(fw, 0.45, fd);
          const finMesh = new THREE.Mesh(finGeo, finMat);
          finMesh.position.y = y;
          towerGroup.add(finMesh);
        }
      }

      if (showVert) {
        const vCount = 6;
        // Vertical fins along W/SW river-facing and S facades
        for (let i = 0; i < vCount; i++) {
          const u = -0.4 + (i / (vCount - 1)) * 0.8;
          // West facade vertical blade
          const wFinGeo = new THREE.BoxGeometry(finDepth, totalTowerH * 0.96, 0.42);
          const wFin = new THREE.Mesh(wFinGeo, finMat);
          wFin.position.set(
            -(g.tower_width_m * midScale) / 2 - finDepth / 2,
            baseY + totalTowerH / 2,
            u * g.tower_depth_m * midScale
          );
          towerGroup.add(wFin);

          // South facade vertical blade
          const sFinGeo = new THREE.BoxGeometry(0.42, totalTowerH * 0.96, finDepth);
          const sFin = new THREE.Mesh(sFinGeo, finMat);
          sFin.position.set(
            u * g.tower_width_m * midScale,
            baseY + totalTowerH / 2,
            (g.tower_depth_m * midScale) / 2 + finDepth / 2
          );
          towerGroup.add(sFin);
        }
      }
    }

    group.add(towerGroup);
  }, [option, solarHeatmap]);

  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(-225, 195, 255);
      controlsRef.current.target.set(0, 78, 0);
      controlsRef.current.update();
    }
  };

  return (
    <section className="bg-swiss-canvas border-b border-swiss-rule">
      {/* Inspector Header */}
      <div className="px-4 py-2.5 bg-swiss-surface border-b border-swiss-rule flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display font-semibold text-[11px] uppercase tracking-[0.08em] text-swiss-navy">
            3D MODEL INSPECTOR
          </span>
          {option && (
            <>
              <span className="text-swiss-rule">|</span>
              <span className="font-display font-semibold text-[12px] text-swiss-ink">
                {option.id}
              </span>
              <span className="text-[11px] text-swiss-muted truncate hidden sm:inline">
                {option.label}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSolarHeatmap((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10.5px] font-display font-semibold uppercase tracking-[0.06em] border transition-colors ${
              solarHeatmap
                ? 'bg-swiss-navy text-white border-swiss-navy'
                : 'bg-swiss-canvas text-swiss-body border-swiss-rule hover:border-swiss-navy'
            }`}
          >
            <Flame className="w-3 h-3" strokeWidth={1.6} />
            Solar Heat Map: {solarHeatmap ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={handleResetCamera}
            className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-display font-semibold uppercase tracking-[0.06em] border border-swiss-rule bg-swiss-canvas text-swiss-body hover:border-swiss-navy"
            title="Reset 3D Orbit Camera"
          >
            <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
            Reset View
          </button>

          {option && (
            <button
              type="button"
              onClick={() => onToggleCompare(option.id)}
              className={`px-2.5 py-1 text-[10.5px] font-display font-semibold uppercase tracking-[0.06em] border transition-colors ${
                isCompared
                  ? 'bg-swiss-ink text-white border-swiss-ink'
                  : 'bg-swiss-canvas text-swiss-navy border-swiss-navy hover:bg-swiss-navy hover:text-white'
              }`}
            >
              {isCompared ? 'In Compare' : '+ Compare'}
            </button>
          )}
        </div>
      </div>

      {/* 3D Canvas + Right Spec Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Three.js Viewport */}
        <div className="lg:col-span-7 relative h-[320px] lg:h-[340px] border-b lg:border-b-0 lg:border-r border-swiss-rule bg-swiss-surface">
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Site Orientation Micro-Legend */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 bg-swiss-canvas/90 border border-swiss-rule px-2.5 py-1.5 text-[10px] space-y-1">
            <div className="flex items-center gap-1.5 text-swiss-ink font-display font-semibold uppercase tracking-[0.05em]">
              <Compass className="w-3 h-3" strokeWidth={1.6} />
              <span>North (-Z)</span>
            </div>
            <div className="flex items-center gap-1.5 text-swiss-navy">
              <span className="w-2.5 h-1.5 bg-swiss-navy inline-block" />
              <span>Saigon River / D1 (W/SW)</span>
            </div>
            <div className="flex items-center gap-1.5 text-swiss-pass">
              <Wind className="w-3 h-3" strokeWidth={1.6} />
              <span>Prevailing Breeze (SE)</span>
            </div>
          </div>

          {/* Solar Thermal Legend when Heat Map ON */}
          {solarHeatmap && (
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 bg-swiss-canvas/90 border border-swiss-rule px-2.5 py-1.5 text-[9.5px]">
              <div className="flex items-center gap-1 font-display font-semibold uppercase tracking-[0.05em] text-swiss-ink mb-1">
                <Sun className="w-3 h-3 text-swiss-alert" strokeWidth={1.6} />
                <span>Annual Face Solar (kWh/m²)</span>
              </div>
              <div className="flex items-center gap-1.5 tabular-nums text-swiss-muted">
                <span>700</span>
                <span
                  className="w-24 h-2 border border-swiss-rule inline-block"
                  style={{
                    background:
                      'linear-gradient(90deg, #003453 0%, #5A7D95 35%, #E6A15C 72%, #C84B31 100%)',
                  }}
                />
                <span>1,550+</span>
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute bottom-2.5 right-2.5 text-[10px] text-swiss-muted bg-swiss-canvas/80 px-2 py-0.5 border border-swiss-rule">
            Drag to Orbit · Scroll to Zoom
          </div>
        </div>

        {/* Selected Option KPI & Geometry Breakdown */}
        <div className="lg:col-span-5 p-4 flex flex-col justify-between gap-3 bg-swiss-canvas">
          {option ? (
            <>
              <div>
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  {option.flags.is_pareto && (
                    <span className="px-2 py-0.5 bg-swiss-navy text-white font-display font-semibold text-[9.5px] uppercase tracking-[0.06em]">
                      PARETO OPTIMAL
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 font-display font-semibold text-[9.5px] uppercase tracking-[0.06em] ${
                      option.flags.leed_daylight_pass
                        ? 'bg-swiss-pass text-white'
                        : 'bg-swiss-alert/15 text-swiss-alert'
                    }`}
                  >
                    LEED sDA {option.flags.leed_daylight_pass ? 'PASS' : 'BELOW 55%'}
                  </span>
                  <span
                    className={`px-2 py-0.5 font-display font-semibold text-[9.5px] uppercase tracking-[0.06em] ${
                      option.flags.qcvn09_pass
                        ? 'bg-swiss-surface border border-swiss-navy text-swiss-navy'
                        : 'bg-swiss-alert/15 text-swiss-alert'
                    }`}
                  >
                    QCVN 09 {option.flags.qcvn09_pass ? 'PASS' : 'EXCEEDS'}
                  </span>
                </div>

                {/* 7 KPI Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 tabular-nums">
                  <div className="p-2 bg-swiss-surface border border-swiss-rule border-t-2 border-t-swiss-navy">
                    <span className="block text-[9.5px] font-display uppercase tracking-[0.05em] text-swiss-muted">
                      EUI
                    </span>
                    <span className="font-display font-semibold text-[16px] text-swiss-navy">
                      {option.kpis.eui_kwh_m2.toFixed(1)}
                    </span>
                    <span className="text-[9.5px] text-swiss-muted block">
                      -{option.kpis.eui_reduction_pct.toFixed(1)}% vs base
                    </span>
                  </div>
                  <div className="p-2 bg-swiss-surface border border-swiss-rule border-t-2 border-t-swiss-pass">
                    <span className="block text-[9.5px] font-display uppercase tracking-[0.05em] text-swiss-muted">
                      Daylight sDA
                    </span>
                    <span
                      className={`font-display font-semibold text-[16px] ${
                        option.flags.leed_daylight_pass ? 'text-swiss-pass' : 'text-swiss-alert'
                      }`}
                    >
                      {option.kpis.sda_pct.toFixed(1)}%
                    </span>
                    <span className="text-[9.5px] text-swiss-muted block">LEED &gt;= 55%</span>
                  </div>
                  <div className="p-2 bg-swiss-surface border border-swiss-rule">
                    <span className="block text-[9.5px] font-display uppercase tracking-[0.05em] text-swiss-muted">
                      River View
                    </span>
                    <span className="font-display font-semibold text-[16px] text-swiss-ink">
                      {option.kpis.river_view_pct.toFixed(1)}%
                    </span>
                    <span className="text-[9.5px] text-swiss-muted block">W/SW frontage</span>
                  </div>
                  <div className="p-2 bg-swiss-surface border border-swiss-rule">
                    <span className="block text-[9.5px] font-display uppercase tracking-[0.05em] text-swiss-muted">
                      Solar Rad
                    </span>
                    <span className="font-display font-semibold text-[15px] text-swiss-ink">
                      {Math.round(option.kpis.solar_rad_kwh_m2)}
                    </span>
                    <span className="text-[9.5px] text-swiss-muted block">kWh/m²·yr</span>
                  </div>
                  <div className="p-2 bg-swiss-surface border border-swiss-rule">
                    <span className="block text-[9.5px] font-display uppercase tracking-[0.05em] text-swiss-muted">
                      Embodied CO₂
                    </span>
                    <span className="font-display font-semibold text-[15px] text-swiss-ink">
                      {Math.round(option.kpis.embodied_carbon_kg_m2)}
                    </span>
                    <span className="text-[9.5px] text-swiss-muted block">kgCO₂e/m²</span>
                  </div>
                  <div className="p-2 bg-swiss-surface border border-swiss-rule">
                    <span className="block text-[9.5px] font-display uppercase tracking-[0.05em] text-swiss-muted">
                      Wind / GFA
                    </span>
                    <span className="font-display font-semibold text-[15px] text-swiss-ink">
                      {option.kpis.wind_score.toFixed(0)}/100
                    </span>
                    <span className="text-[9.5px] text-swiss-muted block">
                      {(option.kpis.gfa_m2 / 1000).toFixed(1)}k m² (FAR {option.kpis.far.toFixed(1)})
                    </span>
                  </div>
                </div>
              </div>

              {/* Parameter & Face Solar Table */}
              <div className="border-t border-swiss-rule pt-2.5 text-[11px] space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-swiss-muted">Envelope / Massing:</span>
                  <span className="font-semibold text-swiss-ink text-right">
                    {option.stage === 1
                      ? `${(option.params as Stage1Params).typology} · ${(option.params as Stage1Params).orientation_deg}° · ${(option.params as Stage1Params).podium_porosity}`
                      : `WWR ${(option.params as Stage2Params).wwr_river_pct}%/${(option.params as Stage2Params).wwr_other_pct}% · ${(option.params as Stage2Params).shading_type} (${(option.params as Stage2Params).shading_depth_m}m)`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-swiss-muted">Tower Dimensions:</span>
                  <span className="tabular-nums text-swiss-body">
                    {option.geometry.tower_width_m}m x {option.geometry.tower_depth_m}m x{' '}
                    {option.geometry.tower_height_m}m ({option.geometry.tower_floors}F)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-swiss-muted">Face Solar (W / S / E / N):</span>
                  <span className="tabular-nums text-swiss-body">
                    {Math.round(option.geometry.face_solar_kwh_m2.front_w)} /{' '}
                    {Math.round(option.geometry.face_solar_kwh_m2.left_s)} /{' '}
                    {Math.round(option.geometry.face_solar_kwh_m2.back_e)} /{' '}
                    {Math.round(option.geometry.face_solar_kwh_m2.right_n)} kWh/m²
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-[12px] text-swiss-muted py-12 text-center">
              Select any option from the Parallel Coordinates chart or Design Matrix to inspect in
              3D.
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
