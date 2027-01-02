'use strict';

// =========================================================================
// 5. COMBAT — Class weapons, heat/overheat, bio-mortar, damage, win/lose
// =========================================================================
function spawnTracerProjectile(origin, targetPos, targetUnit, speed, damage, colorHex, scaleVec, opts) {
  const dir = targetPos.clone().sub(origin);
  if (dir.lengthSq() < 0.0001) {
    dir.set(0, 0, 1);
  } else {
    dir.normalize();
  }
  for (let i = 0; i < tracerPool.length; i++) {
    const tr = tracerPool[i];
    if (tr.active) continue;
    tr.active = true;
    tr.pos.copy(origin);
    tr.vel.copy(dir).multiplyScalar(speed);
    tr.target.copy(targetPos);
    tr.targetUnit = targetUnit;
    tr.damage = damage;
    tr.maxLife = opts && opts.maxLife ? opts.maxLife : 0.72;
    tr.life = tr.maxLife;
    tr.isEnemyMortar = !!(opts && opts.isEnemyMortar);
    tr.heavy = !!(opts && opts.heavy);
    tr.isSrm = !!(opts && opts.isSrm);
    tr.mesh.material.color.setHex(colorHex);
    tr.mesh.scale.copy(scaleVec);
    tr.mesh.position.copy(origin);
    tr.mesh.lookAt(targetPos);
    tr.mesh.visible = true;
    return;
  }
}

function fireMechWeapon(mech, target) {
  const cls = mech.classCfg;
  const muzzleObj = mech.rig.muzzles[mech.muzzleToggle % mech.rig.muzzles.length];
  mech.muzzleToggle++;
  mech.rig.root.position.copy(mech.pos);
  mech.rig.torsoPivot.rotation.y = mech.torsoYaw;
  mech.rig.root.updateMatrixWorld(true);
  muzzleObj.getWorldPosition(_muzzleWorld);

  spawnMuzzleFlash(_muzzleWorld, cls.HEAVY_SHELL ? CONFIG.COLORS.TRACER_HEAVY : CONFIG.COLORS.MUZZLE_FLASH);
  mech.recoil = cls.HEAVY_SHELL ? 1.65 : 1.0;
  state.shotsFired++;

  const aimPos = new THREE.Vector3(
    target ? target.pos.x : mech.pos.x + Math.sin(mech.torsoYaw) * cls.WEAPON_RANGE,
    target ? target.height * 0.48 : 2.5,
    target ? target.pos.z : mech.pos.z + Math.cos(mech.torsoYaw) * cls.WEAPON_RANGE
  );
  aimPos.x += (Math.random() - 0.5) * cls.SPREAD * 2;
  aimPos.z += (Math.random() - 0.5) * cls.SPREAD * 2;

  const scaleVec = cls.HEAVY_SHELL
    ? new THREE.Vector3(1.85, 1.85, 1.75)
    : (cls.key === 'SCOUT' ? new THREE.Vector3(0.85, 0.85, 0.9) : new THREE.Vector3(1.1, 1.1, 1.15));

  spawnTracerProjectile(_muzzleWorld, aimPos, target, cls.SHELL_SPEED, cls.DAMAGE, cls.TRACER_COLOR, scaleVec, {
    heavy: cls.HEAVY_SHELL,
    maxLife: cls.HEAVY_SHELL ? 0.65 : 0.55
  });
}

function fireMechSrm(mech, target) {
  if (!target || !target.alive) return;
  const cls = mech.classCfg;
  mech.rig.root.position.copy(mech.pos);
  mech.rig.torsoPivot.rotation.y = mech.torsoYaw;
  mech.rig.root.updateMatrixWorld(true);
  const shoulderPos = mech.pos.clone().add(new THREE.Vector3(0, mech.height * 0.86, 0));
  spawnMuzzleFlash(shoulderPos, 0xff8d42);
  const perMissile = Math.round((cls.SRM_DAMAGE || 24) / 2);
  const srmScale = new THREE.Vector3(1.45, 1.45, 1.35);
  [-0.8, 0.8].forEach(function (off) {
    const launchPos = shoulderPos.clone().add(new THREE.Vector3(off, 0.2, 0));
    const aimPos = new THREE.Vector3(target.pos.x + (Math.random() - 0.5) * 1.4, target.height * 0.5, target.pos.z + (Math.random() - 0.5) * 1.4);
    spawnTracerProjectile(launchPos, aimPos, target, 64.0, perMissile, 0xff7d3a, srmScale, {
      isSrm: true,
      heavy: false,
      maxLife: 0.8
    });
  });
}

function fireMiniMechWeapon(mini, target) {
  if (!target || !target.alive) return;
  const forwardX = Math.sin(mini.torsoYaw);
  const forwardZ = Math.cos(mini.torsoYaw);
  const rightX = Math.cos(mini.torsoYaw);
  const rightZ = -Math.sin(mini.torsoYaw);
  const muzzlePos = new THREE.Vector3(
    mini.pos.x + forwardX * 1.15 + rightX * mini.muzzleSide,
    1.56,
    mini.pos.z + forwardZ * 1.15 + rightZ * mini.muzzleSide
  );
  mini.muzzleSide = -mini.muzzleSide;
  mini.recoil = 1.0;
  const stats = mini.stats || CONFIG.MINIMECH;

  const aimPos = new THREE.Vector3(
    target.pos.x + (Math.random() - 0.5) * stats.SPREAD * 2,
    target.height * 0.45,
    target.pos.z + (Math.random() - 0.5) * stats.SPREAD * 2
  );
  if (Math.random() < 0.4) {
    spawnMuzzleFlash(muzzlePos, CONFIG.COLORS.TRACER_MINI);
  }
  spawnTracerProjectile(
    muzzlePos,
    aimPos,
    target,
    stats.SHELL_SPEED,
    stats.DAMAGE,
    CONFIG.COLORS.TRACER_MINI,
    new THREE.Vector3(0.62, 0.62, 0.72),
    { heavy: false, maxLife: 0.45 }
  );
}

function fireMonsterMortar(mon, targetUnit) {
  if (!targetUnit || !targetUnit.alive) return;
  const launchPos = new THREE.Vector3(mon.pos.x, mon.height * 0.92, mon.pos.z);
  const aimPos = new THREE.Vector3(
    targetUnit.pos.x + (Math.random() - 0.5) * 3.0,
    1.6,
    targetUnit.pos.z + (Math.random() - 0.5) * 3.0
  );
  spawnMuzzleFlash(launchPos, CONFIG.COLORS.TRACER_MORTAR);
  spawnTracerProjectile(
    launchPos,
    aimPos,
    targetUnit,
    mon.cfg.MORTAR_SPEED || 38.0,
    mon.cfg.ATTACK_DAMAGE,
    CONFIG.COLORS.TRACER_MORTAR,
    new THREE.Vector3(3.2, 3.2, 1.1),
    { isEnemyMortar: true, heavy: true, maxLife: 1.5 }
  );
}

function isBaseUnit(unit) {
  return !!(unit && unit.spawnTimer !== undefined && unit.rallyMode !== undefined);
}

function isMiniMechUnit(unit) {
  return !!(unit && unit.baseId !== undefined);
}

function applyDamage(unit, amount, impactPos, heavy) {
  if (!unit || !unit.alive) return;
  unit.hp = Math.max(0, unit.hp - amount);
  unit.hitFlash = 1.0;

  if (impactPos) {
    spawnImpactBurst(impactPos, heavy && !isMiniMechUnit(unit));
  }

  if (unit.hp <= 0) {
    unit.alive = false;
    if (unit.vel) unit.vel.set(0, 0, 0);

    if (unit.team === 'enemy') {
      state.kills++;
      if (unit.isSwarm) {
        spawnImpactBurst(unit.pos.clone().setY(0.9), false);
        spawnScorch(unit.pos.x, unit.pos.z, 2.2);
      } else if (unit.type === 'SLAGBACK') {
        spawnExplosion(unit.pos, 1.65, 0x8ef238);
      } else if (unit.type === 'KRAGMAW') {
        spawnExplosion(unit.pos, 1.2, 0xff7d34);
      } else {
        spawnExplosion(unit.pos, 0.82, 0xffa83c);
      }
    } else if (isBaseUnit(unit)) {
      spawnExplosion(unit.pos, 2.2, 0xff6a24);
      showRadio(unit.callsign + ' FORWARD MECH-BAY DESTROYED!', true);
      syncBaseStripUI();
      syncTopHud();
    } else if (isMiniMechUnit(unit)) {
      spawnExplosion(unit.pos, 0.58, 0x7ef29a);
      if (unit.rig && unit.rig.root && unit.rig.root.parent) {
        unit.rig.root.parent.remove(unit.rig.root);
      }
      syncBaseStripUI();
      syncTopHud();
    } else {
      // Hero mech destroyed
      spawnExplosion(unit.pos, 1.85, 0xff8a34);
      state.selectedIds.delete(unit.id);
      unit.rig.ring.visible = false;
      unit.rig.rangeRing.visible = false;
      showRadio(unit.callsign + ' (' + unit.name + ') DESTROYED!', true);
      syncRosterUI();
    }
    evaluateMatchOutcome();
  }
}

function updateCombat(dt) {
  for (let i = 0; i < tracerPool.length; i++) {
    const tr = tracerPool[i];
    if (!tr.active) continue;

    tr.life -= dt;
    const stepDist = tr.vel.length() * dt;
    const toTarget = tr.target.clone().sub(tr.pos);
    const remainDist = toTarget.length();

    if (tr.life <= 0 || remainDist <= stepDist + 0.9) {
      if (tr.isEnemyMortar) {
        // Slagback bio-mortar impact + shockwave splash against mechs, bases, & mini-mechs
        const splashPos = new THREE.Vector3(tr.target.x, 0.6, tr.target.z);
        spawnExplosion(splashPos, 1.15, 0x8ef238);
        const hitGroups = [state.mechs, state.bases, state.miniMechs];
        for (let g = 0; g < hitGroups.length; g++) {
          const list = hitGroups[g];
          for (let uIdx = 0; uIdx < list.length; uIdx++) {
            const u = list[uIdx];
            if (!u.alive) continue;
            const d = Math.hypot(u.pos.x - splashPos.x, u.pos.z - splashPos.z);
            if (d <= 5.0 + u.radius * 0.4) {
              const falloff = d <= 3.0 ? 1.0 : 0.65;
              applyDamage(u, Math.round(tr.damage * falloff), u.pos.clone().setY(Math.min(2.6, u.height * 0.5)), true);
            }
          }
        }
      } else {
        // Player weapon impact against monsters
        let hitUnit = null;
        if (tr.targetUnit && tr.targetUnit.alive && tr.targetUnit.pos.distanceTo(tr.target) < 8.5) {
          hitUnit = tr.targetUnit;
        } else {
          hitUnit = findNearestLiving(tr.target, state.monsters, 3.8);
        }

        const hitPos = hitUnit
          ? new THREE.Vector3(hitUnit.pos.x, hitUnit.height * 0.45, hitUnit.pos.z)
          : tr.target.clone();

        if (hitUnit) {
          applyDamage(hitUnit, tr.damage, hitPos, tr.heavy);
        } else {
          spawnImpactBurst(new THREE.Vector3(hitPos.x, 0.35, hitPos.z), tr.heavy);
          if (tr.heavy || Math.random() < 0.22) spawnScorch(hitPos.x, hitPos.z, tr.heavy ? 4.6 : 2.4);
        }
      }

      tr.active = false;
      tr.mesh.visible = false;
      tr.targetUnit = null;
      tr.isEnemyMortar = false;
      tr.heavy = false;
      tr.isSrm = false;
      tr.mesh.scale.set(1, 1, 1);
    } else {
      tr.pos.addScaledVector(tr.vel, dt);
      if (tr.isEnemyMortar) {
        // Subtle ballistic arc for Slagback bio-mortar
        const totalDist = Math.max(1, tr.pos.distanceTo(tr.target) + remainDist);
        const progress = 1 - (remainDist / totalDist);
        tr.pos.y += Math.sin(Math.min(1, progress) * Math.PI) * 0.28;
        if (Math.random() < dt * 16) {
          spawnParticle(tr.pos.x, tr.pos.y, tr.pos.z, 0, 0.8, 0, false, 0.45, 1.1, 0.26, 0x6cb832);
        }
      }
      tr.mesh.position.copy(tr.pos);
    }
  }

  // Prune destroyed mini-mechs & finished monster wrecks so long epic battles stay silky on Chromebooks
  for (let i = state.miniMechs.length - 1; i >= 0; i--) {
    if (!state.miniMechs[i].alive) {
      state.miniMechs.splice(i, 1);
    }
  }
  for (let i = state.monsters.length - 1; i >= 0; i--) {
    const mon = state.monsters[i];
    if (!mon.alive && mon.deathProgress >= 1) {
      if (mon.rig && mon.rig.root && mon.rig.root.parent) {
        mon.rig.root.parent.remove(mon.rig.root);
      }
      state.monsters.splice(i, 1);
    }
  }
}

function evaluateMatchOutcome() {
  if (state.phase !== 'playing') return;
  const aliveMechs = countLiving(state.mechs);
  const aliveMonsters = countLiving(state.monsters);

  if (aliveMechs === 0) {
    state.phase = 'defeat';
    openEndModal(false);
  } else if (state.allWavesSpawned && aliveMonsters === 0) {
    state.phase = 'victory';
    openEndModal(true);
  }
}
