'use strict';

function updateAI(dt) {
  updateWaveDirector(dt);
  updateBases(dt);

  const halfBound = CONFIG.WORLD.PLAY_HALF - 2;

  // --- HERO MECH AI ---
  for (let i = 0; i < state.mechs.length; i++) {
    const m = state.mechs[i];
    if (!m.alive) continue;
    const cls = m.classCfg;

    // Heat dissipation & overheat / vent timers
    m.cooldown = Math.max(0, m.cooldown - dt);
    m.ventCooldown = Math.max(0, m.ventCooldown - dt);
    m.ventLockout = Math.max(0, m.ventLockout - dt);

    const movingNow = m.vel.lengthSq() > 1.0;
    let coolRate = cls.HEAT_COOL_RATE * (movingNow ? CONFIG.HEAT.MOVING_COOL_MULT : 1.0);
    if (m.overheated) {
      coolRate *= CONFIG.HEAT.OVERHEAT_COOL_MULT;
      m.overheatTimer = Math.max(0, m.overheatTimer - dt);
    }
    m.heat = Math.max(0, m.heat - coolRate * dt);
    if (m.overheated && m.overheatTimer <= 0 && m.heat <= 45) {
      m.overheated = false;
    }

    m.vel.set(0, 0, 0);
    let moveTarget = null;
    let aimTarget = null;

    // Check explicit attack target (persists even while kiting with joystick!)
    if (m.order.type === 'attack') {
      const explicit = findUnitById(state.monsters, m.order.targetId);
      if (explicit) {
        aimTarget = explicit;
        const d = m.pos.distanceTo(explicit.pos);
        if (!state.joystick.active && d > cls.WEAPON_RANGE * 0.90) {
          moveTarget = explicit.pos;
        }
        m.statusText = 'ENGAGE';
      } else {
        m.order.type = 'hold';
        m.order.targetId = null;
      }
    }

    // Live onscreen joystick movement overrides destination while held
    const drivenByJoystick = state.joystick.active && state.joystick.throttle > 0 && state.selectedIds.has(m.id);
    if (drivenByJoystick) {
      if (m.order.type === 'move') {
        m.order.type = 'hold';
        m.order.targetPos = null;
      }
      m.vel.x = state.joystick.worldDir.x * cls.MOVE_SPEED * state.joystick.throttle;
      m.vel.z = state.joystick.worldDir.z * cls.MOVE_SPEED * state.joystick.throttle;
      m.statusText = m.overheated ? 'SCRAM' : (aimTarget ? 'STRAFE' : 'MOVE');
    } else if (!aimTarget && m.order.type === 'move' && m.order.targetPos) {
      const d = m.pos.distanceTo(m.order.targetPos);
      if (d <= 1.1) {
        m.order.type = 'hold';
        m.order.targetPos = null;
        m.statusText = 'HOLD';
      } else {
        moveTarget = m.order.targetPos;
        m.statusText = 'MOVE';
      }
    }

    // Target acquisition while holding or moving (fire on the move!)
    if (!aimTarget) {
      aimTarget = findNearestLiving(m.pos, state.monsters, cls.ACQUIRE_RANGE);
      if (aimTarget && m.order.type === 'hold') {
        m.statusText = 'FIRING';
      }
    }
    if (m.overheated) {
      m.statusText = 'SCRAM';
    }

    if (moveTarget && !drivenByJoystick) {
      const dirX = moveTarget.x - m.pos.x;
      const dirZ = moveTarget.z - m.pos.z;
      const dist = Math.hypot(dirX, dirZ);
      if (dist > 0.01) {
        m.vel.x = (dirX / dist) * cls.MOVE_SPEED;
        m.vel.z = (dirZ / dist) * cls.MOVE_SPEED;
      }
    }

    // Hero mech separation against hero mechs & living bases
    for (let j = 0; j < state.mechs.length; j++) {
      if (i === j || !state.mechs[j].alive) continue;
      const other = state.mechs[j];
      const sx = m.pos.x - other.pos.x;
      const sz = m.pos.z - other.pos.z;
      const d = Math.hypot(sx, sz);
      const minSep = m.radius + other.radius + 1.1;
      if (d > 0.001 && d < minSep) {
        const push = ((minSep - d) / minSep) * 14.0;
        m.vel.x += (sx / d) * push;
        m.vel.z += (sz / d) * push;
      }
    }
    for (let j = 0; j < state.bases.length; j++) {
      const b = state.bases[j];
      if (!b.alive) continue;
      const sx = m.pos.x - b.pos.x;
      const sz = m.pos.z - b.pos.z;
      const d = Math.hypot(sx, sz);
      const minSep = m.radius + b.radius + 0.9;
      if (d > 0.001 && d < minSep) {
        const push = ((minSep - d) / minSep) * 16.0;
        m.vel.x += (sx / d) * push;
        m.vel.z += (sz / d) * push;
      }
    }

    m.pos.x = Math.max(-halfBound, Math.min(halfBound, m.pos.x + m.vel.x * dt));
    m.pos.z = Math.max(-halfBound, Math.min(halfBound, m.pos.z + m.vel.z * dt));

    // Rotate legs toward movement velocity
    if (m.vel.lengthSq() > 0.25) {
      const moveYaw = Math.atan2(m.vel.x, m.vel.z);
      m.legYaw = moveAngleTowards(m.legYaw, moveYaw, CONFIG.MECHS.TURN_SPEED * dt);
    } else if (aimTarget) {
      const targetYaw = Math.atan2(aimTarget.pos.x - m.pos.x, aimTarget.pos.z - m.pos.z);
      m.legYaw = moveAngleTowards(m.legYaw, targetYaw, CONFIG.MECHS.TURN_SPEED * 0.5 * dt);
    }

    // Rotate upper torso independently toward target (or align with legs)
    const desiredTorsoYaw = aimTarget
      ? Math.atan2(aimTarget.pos.x - m.pos.x, aimTarget.pos.z - m.pos.z)
      : m.legYaw;
    m.torsoYaw = moveAngleTowards(m.torsoYaw, desiredTorsoYaw, CONFIG.MECHS.TORSO_TURN_SPEED * dt);

    // Weapon firing trigger (blocked during overheat scram or manual coolant flush)
    const weaponsOnline = !m.overheated && m.ventLockout <= 0;
    if (aimTarget && weaponsOnline) {
      const distToTarget = m.pos.distanceTo(aimTarget.pos);
      const aimErr = Math.abs(normalizeAngle(desiredTorsoYaw - m.torsoYaw));
      if (distToTarget <= cls.WEAPON_RANGE + aimTarget.radius * 0.45 && aimErr < 0.34 && m.cooldown <= 0 && m.burstRemaining === 0) {
        m.burstRemaining = cls.BURST_SHELLS;
        m.burstTimer = 0;
        m.cooldown = cls.FIRE_COOLDOWN;

        // Apply heat for this volley
        m.heat = Math.min(m.maxHeat, m.heat + cls.HEAT_PER_VOLLEY);
        if (m.heat >= m.maxHeat) {
          m.overheated = true;
          m.overheatTimer = CONFIG.HEAT.OVERHEAT_DURATION;
          m.burstRemaining = 0;
          state.overheats++;
          spawnHeatSteam(m, true);
          showRadio(m.callsign + ' (' + m.name + ') OVERHEAT — REACTOR SCRAM!', true);
        } else if (cls.SRM_EVERY > 0 && (m.volleyCount % cls.SRM_EVERY === 0)) {
          fireMechSrm(m, aimTarget);
        }
        m.volleyCount++;
      }
    } else if (!weaponsOnline) {
      m.burstRemaining = 0;
    }

    if (m.burstRemaining > 0 && weaponsOnline) {
      m.burstTimer -= dt;
      if (m.burstTimer <= 0) {
        fireMechWeapon(m, aimTarget);
        m.burstRemaining--;
        m.burstTimer = cls.BURST_INTERVAL;
      }
    }
  }

  // --- MINI-MECH SWARM AI (per-base-type drones: Auto-Engage + Follow/Roam Stances) ---
  const escortAnchor = computeEscortAnchor();

  for (let i = 0; i < state.miniMechs.length; i++) {
    const mm = state.miniMechs[i];
    if (!mm.alive) continue;
    const miniCfg = mm.stats || CONFIG.MINIMECH;

    mm.cooldown = Math.max(0, mm.cooldown - dt);
    mm.scanTimer -= dt;

    const parentBase = findUnitById(state.bases, mm.baseId);
    const rallyMode = parentBase ? parentBase.rallyMode : state.globalRallyMode;

    // Staggered target scan every ~0.18s (keeps 36 mini-mechs x 50 monsters ultra-fast)
    let target = findUnitById(state.monsters, mm.targetId);
    if (!target || mm.scanTimer <= 0) {
      mm.scanTimer = 0.16 + Math.random() * 0.08;
      const searchOrigin = (rallyMode === 'roam' && parentBase) ? parentBase.pos : mm.pos;
      const searchRad = rallyMode === 'roam' ? 44.0 : miniCfg.ACQUIRE_RANGE;
      const found = findNearestLiving(mm.pos, state.monsters, miniCfg.ACQUIRE_RANGE) ||
                    findNearestLiving(searchOrigin, state.monsters, searchRad);
      target = found;
      mm.targetId = target ? target.id : null;
    }

    // Compute formation escort / patrol slot
    const slotAng = mm.orbitAngle + state.elapsed * 0.22;
    let anchorX = parentBase ? parentBase.pos.x : escortAnchor.x;
    let anchorZ = parentBase ? parentBase.pos.z : escortAnchor.z;
    if (rallyMode === 'follow' && escortAnchor.valid) {
      anchorX = escortAnchor.x;
      anchorZ = escortAnchor.z;
    }
    const desiredX = anchorX + Math.cos(slotAng) * mm.orbitDist;
    const desiredZ = anchorZ + Math.sin(slotAng) * mm.orbitDist - (rallyMode === 'follow' ? 3.5 : 0);

    mm.vel.set(0, 0, 0);
    let aimTarget = null;

    if (target && target.alive) {
      const tdx = target.pos.x - mm.pos.x;
      const tdz = target.pos.z - mm.pos.z;
      const tDist = Math.hypot(tdx, tdz);

      // Do not chase farther than leash from escort/base anchor
      const distFromAnchor = Math.hypot(mm.pos.x - anchorX, mm.pos.z - anchorZ);
      if (tDist <= miniCfg.WEAPON_RANGE + target.radius * 0.45) {
        aimTarget = target;
        // Slight tactical sidestep if monster gets right in its face
        if (!target.cfg.IS_RANGED && tDist < 6.5) {
          const inv = 1 / Math.max(0.01, tDist);
          mm.vel.x = -tdx * inv * (miniCfg.MOVE_SPEED * 0.45);
          mm.vel.z = -tdz * inv * (miniCfg.MOVE_SPEED * 0.45);
        }
      } else if (tDist <= miniCfg.ACQUIRE_RANGE + 6 && distFromAnchor < miniCfg.LEASH_RADIUS + 14) {
        aimTarget = tDist <= miniCfg.WEAPON_RANGE + target.radius ? target : null;
        mm.vel.x = (tdx / Math.max(0.01, tDist)) * miniCfg.MOVE_SPEED;
        mm.vel.z = (tdz / Math.max(0.01, tDist)) * miniCfg.MOVE_SPEED;
      }
    }

    if (mm.vel.lengthSq() < 0.05) {
      const gdx = desiredX - mm.pos.x;
      const gdz = desiredZ - mm.pos.z;
      const gDist = Math.hypot(gdx, gdz);
      if (gDist > 1.8) {
        const spd = gDist > 14 ? miniCfg.MOVE_SPEED * 1.12 : miniCfg.MOVE_SPEED * 0.78;
        mm.vel.x = (gdx / gDist) * spd;
        mm.vel.z = (gdz / gDist) * spd;
      }
    }

    // Soft squared-distance separation against other mini-mechs, hero mechs, and living bases
    for (let j = 0; j < state.miniMechs.length; j++) {
      if (i === j || !state.miniMechs[j].alive) continue;
      const other = state.miniMechs[j];
      const sx = mm.pos.x - other.pos.x;
      const sz = mm.pos.z - other.pos.z;
      const minSep = mm.radius + other.radius + 0.9;
      const d2 = sx * sx + sz * sz;
      if (d2 > 0.0001 && d2 < minSep * minSep) {
        const d = Math.sqrt(d2);
        const push = ((minSep - d) / minSep) * 14.0;
        mm.vel.x += (sx / d) * push;
        mm.vel.z += (sz / d) * push;
      }
    }
    for (let j = 0; j < state.mechs.length; j++) {
      const hero = state.mechs[j];
      if (!hero.alive) continue;
      const sx = mm.pos.x - hero.pos.x;
      const sz = mm.pos.z - hero.pos.z;
      const minSep = mm.radius + hero.radius + 1.1;
      const d2 = sx * sx + sz * sz;
      if (d2 > 0.0001 && d2 < minSep * minSep) {
        const d = Math.sqrt(d2);
        const push = ((minSep - d) / minSep) * 16.0;
        mm.vel.x += (sx / d) * push;
        mm.vel.z += (sz / d) * push;
      }
    }
    for (let j = 0; j < state.bases.length; j++) {
      const b = state.bases[j];
      if (!b.alive) continue;
      const sx = mm.pos.x - b.pos.x;
      const sz = mm.pos.z - b.pos.z;
      const minSep = mm.radius + b.radius + 1.0;
      const d2 = sx * sx + sz * sz;
      if (d2 > 0.0001 && d2 < minSep * minSep) {
        const d = Math.sqrt(d2);
        const push = ((minSep - d) / minSep) * 18.0;
        mm.vel.x += (sx / d) * push;
        mm.vel.z += (sz / d) * push;
      }
    }

    mm.pos.x = Math.max(-halfBound, Math.min(halfBound, mm.pos.x + mm.vel.x * dt));
    mm.pos.z = Math.max(-halfBound, Math.min(halfBound, mm.pos.z + mm.vel.z * dt));

    if (mm.vel.lengthSq() > 0.2) {
      mm.legYaw = moveAngleTowards(mm.legYaw, Math.atan2(mm.vel.x, mm.vel.z), miniCfg.TURN_SPEED * dt);
    }
    const desiredTorso = aimTarget
      ? Math.atan2(aimTarget.pos.x - mm.pos.x, aimTarget.pos.z - mm.pos.z)
      : mm.legYaw;
    mm.torsoYaw = moveAngleTowards(mm.torsoYaw, desiredTorso, miniCfg.TURN_SPEED * 1.2 * dt);

    if (aimTarget && mm.cooldown <= 0) {
      fireMiniMechWeapon(mm, aimTarget);
      mm.cooldown = miniCfg.FIRE_COOLDOWN * (0.9 + Math.random() * 0.2);
    }
  }

  // --- MONSTER SWARM & TITAN AI (RAVAGER, SKITTERHOUND, KRAGMAW, SLAGBACK) ---
  for (let i = 0; i < state.monsters.length; i++) {
    const mon = state.monsters[i];
    if (!mon.alive) continue;
    const monCfg = mon.cfg;

    mon.vel.set(0, 0, 0);
    mon.attackCooldown = Math.max(0, mon.attackCooldown - dt);
    mon.scanTimer -= dt;

    // Multi-target selection across hero mechs, forward bases, and mini-mechs
    let target = findPlayerTargetById(mon.targetId);
    if (!target || mon.scanTimer <= 0) {
      mon.scanTimer = 0.18 + Math.random() * 0.1;
      let best = null;
      let bestScore = 999999;
      const heavyBias = (mon.type === 'KRAGMAW' || mon.type === 'SLAGBACK');

      for (let j = 0; j < state.mechs.length; j++) {
        const m = state.mechs[j];
        if (!m.alive) continue;
        const d = Math.hypot(m.pos.x - mon.pos.x, m.pos.z - mon.pos.z);
        const score = heavyBias ? d * 0.72 : d * 0.95;
        if (score < bestScore) { bestScore = score; best = m; }
      }
      for (let j = 0; j < state.bases.length; j++) {
        const b = state.bases[j];
        if (!b.alive) continue;
        const d = Math.hypot(b.pos.x - mon.pos.x, b.pos.z - mon.pos.z);
        const score = heavyBias ? d * 0.85 : d * 1.05;
        if (score < bestScore) { bestScore = score; best = b; }
      }
      for (let j = 0; j < state.miniMechs.length; j++) {
        const mm = state.miniMechs[j];
        if (!mm.alive) continue;
        const d = Math.hypot(mm.pos.x - mon.pos.x, mm.pos.z - mon.pos.z);
        const score = heavyBias ? d * 1.25 : d * 0.88;
        if (score < bestScore) { bestScore = score; best = mm; }
      }

      target = best;
      mon.targetId = target ? target.id : null;
    }
    if (!target) continue;

    const dx = target.pos.x - mon.pos.x;
    const dz = target.pos.z - mon.pos.z;
    const dist = Math.hypot(dx, dz);
    const targetYaw = Math.atan2(dx, dz);
    mon.yaw = moveAngleTowards(mon.yaw, targetYaw, monCfg.TURN_SPEED * dt);

    // Attack windup resolution (melee strike or Slagback bio-mortar)
    if (mon.windupTimer > 0) {
      mon.windupTimer -= dt;
      if (mon.windupTimer <= 0) {
        if (mon.windupIsMortar) {
          fireMonsterMortar(mon, target);
        } else {
          const reach = (monCfg.MELEE_RANGE || monCfg.ATTACK_RANGE) + target.radius * 0.65;
          const nowDist = mon.pos.distanceTo(target.pos);
          if (target.alive && nowDist <= reach + 1.5) {
            const dmg = monCfg.MELEE_DAMAGE || monCfg.ATTACK_DAMAGE;
            applyDamage(target, dmg, target.pos.clone().setY(Math.min(3.0, target.height * 0.5)), mon.type === 'SLAGBACK');
            mon.lungeOffset = mon.isSwarm ? 0.9 : (mon.type === 'SLAGBACK' ? 2.1 : 1.5);
            spawnImpactBurst(
              new THREE.Vector3(
                (mon.pos.x + target.pos.x) * 0.5,
                Math.min(2.8, target.height * 0.5),
                (mon.pos.z + target.pos.z) * 0.5
              ),
              mon.type === 'SLAGBACK'
            );
          }
        }
        mon.windupIsMortar = false;
        mon.attackCooldown = monCfg.ATTACK_COOLDOWN;
      }
    } else if (monCfg.IS_RANGED) {
      // Slagback: mortar from standoff range, heavy slam at point-blank
      const meleeReach = monCfg.MELEE_RANGE + target.radius * 0.55;
      const mortarReach = monCfg.ATTACK_RANGE + target.radius * 0.4;
      if (dist <= meleeReach) {
        if (mon.attackCooldown <= 0) {
          mon.windupTimer = monCfg.ATTACK_WINDUP * 0.8;
          mon.windupIsMortar = false;
        }
      } else if (dist <= mortarReach) {
        if (mon.attackCooldown <= 0) {
          mon.windupTimer = monCfg.ATTACK_WINDUP;
          mon.windupIsMortar = true;
        }
      } else {
        mon.vel.x = (dx / Math.max(0.01, dist)) * monCfg.MOVE_SPEED;
        mon.vel.z = (dz / Math.max(0.01, dist)) * monCfg.MOVE_SPEED;
      }
    } else {
      // Melee swarm & assault beasts (Ravager, Skitterhound, Kragmaw)
      const meleeReach = monCfg.ATTACK_RANGE + target.radius * 0.55;
      if (dist <= meleeReach) {
        if (mon.attackCooldown <= 0) {
          mon.windupTimer = monCfg.ATTACK_WINDUP;
          mon.windupIsMortar = false;
        }
      } else {
        mon.vel.x = (dx / Math.max(0.01, dist)) * monCfg.MOVE_SPEED;
        mon.vel.z = (dz / Math.max(0.01, dist)) * monCfg.MOVE_SPEED;
      }
    }

    // Fast squared-distance monster-to-monster separation (handles 45+ swarm units cleanly)
    for (let j = 0; j < state.monsters.length; j++) {
      if (i === j || !state.monsters[j].alive) continue;
      const other = state.monsters[j];
      const sx = mon.pos.x - other.pos.x;
      const sz = mon.pos.z - other.pos.z;
      const minSep = mon.radius + other.radius + (mon.isSwarm ? 0.55 : 1.05);
      const d2 = sx * sx + sz * sz;
      if (d2 > 0.0001 && d2 < minSep * minSep) {
        const d = Math.sqrt(d2);
        const push = ((minSep - d) / minSep) * 14.0;
        mon.vel.x += (sx / d) * push;
        mon.vel.z += (sz / d) * push;
      }
    }

    mon.pos.x = Math.max(-halfBound, Math.min(halfBound, mon.pos.x + mon.vel.x * dt));
    mon.pos.z = Math.max(-halfBound, Math.min(halfBound, mon.pos.z + mon.vel.z * dt));
  }
}
