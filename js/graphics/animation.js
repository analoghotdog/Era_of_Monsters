'use strict';

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function moveAngleTowards(current, target, maxStep) {
  const diff = normalizeAngle(target - current);
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

const _muzzleWorld = new THREE.Vector3();
function updateUnitAnimations(dt) {
  // Forward Bases
  for (let i = 0; i < state.bases.length; i++) {
    const b = state.bases[i];
    const rig = b.rig;
    if (!b.alive) {
      if (b.deathProgress < 1) {
        b.deathProgress = Math.min(1, b.deathProgress + dt * 1.1);
        rig.root.position.y = -b.deathProgress * 1.8;
        rig.root.rotation.z = b.deathProgress * 0.16;
      }
      rig.statusRing.visible = false;
      b.smokeTimer -= dt;
      if (b.smokeTimer <= 0) {
        b.smokeTimer = 0.26 + Math.random() * 0.2;
        spawnParticle(
          b.pos.x + (Math.random() - 0.5) * 4.5, 2.2, b.pos.z + (Math.random() - 0.5) * 4.5,
          (Math.random() - 0.5) * 1.1, 3.6 + Math.random() * 1.8, (Math.random() - 0.5) * 1.1,
          false, 1.5, 3.8, 1.1, 0x22201e
        );
      }
      continue;
    }

    rig.radarPivot.rotation.y += dt * 1.9;
    b.fabPulse = Math.max(0, b.fabPulse - dt * 1.8);

    // Beacon & bay glow reflect rally stance, fabrication pulse, and damage
    if (b.hp < b.maxHp * 0.35) {
      const warn = 0.5 + 0.5 * Math.sin(state.elapsed * 10);
      rig.beaconMat.color.setHex(0xff5238);
      rig.beaconMat.emissive.setHex(0xd82a14);
      rig.beaconMat.emissiveIntensity = 1.0 + warn * 1.1;
    } else if (b.rallyMode === 'follow') {
      rig.beaconMat.color.setHex(0x58e878);
      rig.beaconMat.emissive.setHex(0x2ec252);
      rig.beaconMat.emissiveIntensity = 1.3 + b.fabPulse * 1.4;
    } else {
      rig.beaconMat.color.setHex(0xe8aa38);
      rig.beaconMat.emissive.setHex(0xc47814);
      rig.beaconMat.emissiveIntensity = 1.3 + b.fabPulse * 1.4;
    }
    rig.bayGlowMat.emissiveIntensity = 0.65 + b.fabPulse * 2.1;
    rig.statusRing.material.color.setHex(b.rallyMode === 'follow' ? 0x58e878 : 0xe8aa38);

    if (b.hp < b.maxHp * 0.55) {
      b.smokeTimer -= dt;
      if (b.smokeTimer <= 0) {
        b.smokeTimer = 0.28;
        spawnParticle(
          b.pos.x + (Math.random() - 0.5) * 3.4, 3.2, b.pos.z + (Math.random() - 0.5) * 3.4,
          (Math.random() - 0.5) * 0.9, 2.8, (Math.random() - 0.5) * 0.9,
          false, 0.9, 2.5, 0.85, b.hp < b.maxHp * 0.28 ? 0x262422 : 0x5a5753
        );
      }
    }
  }

  // Mini-Mechs (MK-I SENTINEL)
  for (let i = 0; i < state.miniMechs.length; i++) {
    const mm = state.miniMechs[i];
    const rig = mm.rig;
    rig.root.position.copy(mm.pos);
    rig.legsPivot.rotation.y = mm.legYaw;
    rig.torsoPivot.rotation.y = mm.torsoYaw;

    mm.recoil = Math.max(0, mm.recoil - dt * 6.0);
    rig.torsoPivot.position.y = rig.baseTorsoY - mm.recoil * 0.08;

    const speed = mm.vel.length();
    if (speed > 0.4) {
      mm.walkPhase += dt * (speed * 1.18);
      const s = Math.sin(mm.walkPhase);
      rig.leftLeg.rotation.x = s * 0.52;
      rig.rightLeg.rotation.x = -s * 0.52;
      rig.torsoPivot.position.y += Math.abs(s) * 0.14;
    } else {
      rig.leftLeg.rotation.x *= Math.max(0, 1 - dt * 10);
      rig.rightLeg.rotation.x *= Math.max(0, 1 - dt * 10);
    }
  }

  // Hero Mechs
  for (let i = 0; i < state.mechs.length; i++) {
    const m = state.mechs[i];
    const rig = m.rig;

    if (!m.alive) {
      if (m.deathProgress < 1) {
        m.deathProgress = Math.min(1, m.deathProgress + dt * 1.4);
        rig.root.position.y = -m.deathProgress * 1.6;
        rig.root.rotation.x = m.deathProgress * 0.48;
        rig.root.rotation.z = m.deathProgress * 0.25;
      }
      m.smokeTimer -= dt;
      if (m.smokeTimer <= 0) {
        m.smokeTimer = 0.28 + Math.random() * 0.25;
        spawnParticle(
          m.pos.x + (Math.random() - 0.5) * 1.6, 1.8, m.pos.z + (Math.random() - 0.5) * 1.6,
          (Math.random() - 0.5) * 0.8, 3.0 + Math.random() * 1.5, (Math.random() - 0.5) * 0.8,
          false, 1.0, 2.8, 0.9, 0x262524
        );
      }
      continue;
    }

    // Apply world transform
    rig.root.position.copy(m.pos);
    rig.legsPivot.rotation.y = m.legYaw;
    rig.torsoPivot.rotation.y = m.torsoYaw;

    // Recoil kick on torso
    m.recoil = Math.max(0, m.recoil - dt * 4.5);
    rig.torsoPivot.position.y = rig.baseTorsoY - m.recoil * 0.14 * rig.chassisScale;

    // Articulated biped walk cycle
    const speed = m.vel.length();
    if (speed > 0.4) {
      m.walkPhase += dt * (speed * 0.72 / rig.chassisScale);
      const s = Math.sin(m.walkPhase);
      const liftL = Math.max(0, Math.cos(m.walkPhase));
      const liftR = Math.max(0, -Math.cos(m.walkPhase));

      rig.leftLeg.hip.rotation.x = s * 0.42;
      rig.leftLeg.knee.rotation.x = -liftL * 0.45;
      rig.rightLeg.hip.rotation.x = -s * 0.42;
      rig.rightLeg.knee.rotation.x = -liftR * 0.45;
      rig.torsoPivot.position.y += Math.abs(s) * 0.24 * rig.chassisScale;

      // Subtle heavy footstep dust puff
      m.stepTimer -= dt;
      if (m.stepTimer <= 0) {
        m.stepTimer = Math.max(0.28, 0.62 - speed * 0.018);
        spawnParticle(
          m.pos.x, 0.25, m.pos.z,
          (Math.random() - 0.5) * 1.4, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 1.4,
          false, 0.55 * rig.chassisScale, 1.7 * rig.chassisScale, 0.45, 0x766b5c
        );
      }
    } else {
      // Settle stance smoothly
      rig.leftLeg.hip.rotation.x *= Math.max(0, 1 - dt * 8);
      rig.leftLeg.knee.rotation.x *= Math.max(0, 1 - dt * 8);
      rig.rightLeg.hip.rotation.x *= Math.max(0, 1 - dt * 8);
      rig.rightLeg.knee.rotation.x *= Math.max(0, 1 - dt * 8);
    }

    // Reactor heat glow & exhaust steam FX
    const heatRatio = Math.min(1, m.heat / m.maxHeat);
    if (m.overheated) {
      const pulse = 0.7 + 0.3 * Math.sin(state.elapsed * 14);
      rig.ventGlowMat.emissive.setRGB(1.0 * pulse, 0.24 * pulse, 0.05);
    } else if (heatRatio > 0.45) {
      const glow = (heatRatio - 0.45) / 0.55;
      rig.ventGlowMat.emissive.setRGB(glow * 0.95, glow * 0.38, glow * 0.06);
    } else {
      rig.ventGlowMat.emissive.setRGB(0, 0, 0);
    }

    if (m.overheated || m.ventLockout > 0 || heatRatio >= 0.72) {
      m.heatSteamTimer -= dt;
      if (m.heatSteamTimer <= 0) {
        m.heatSteamTimer = m.overheated ? 0.14 : 0.28;
        spawnHeatSteam(m, m.overheated || m.ventLockout > 0);
      }
    }

    // Damage smoke when below 45% HP
    if (m.hp < m.maxHp * 0.45) {
      m.smokeTimer -= dt;
      if (m.smokeTimer <= 0) {
        m.smokeTimer = 0.22;
        spawnParticle(
          m.pos.x, m.height * 0.72, m.pos.z,
          (Math.random() - 0.5) * 0.9, 2.8, (Math.random() - 0.5) * 0.9,
          false, 0.65, 2.1, 0.65, m.hp < m.maxHp * 0.25 ? 0x2a2725 : 0x55524e
        );
      }
    }

    // Hit flash decay
    if (m.hitFlash > 0) {
      m.hitFlash = Math.max(0, m.hitFlash - dt * 5);
      const em = m.hitFlash * 0.6;
      rig.flashMaterials.forEach(function (mat) {
        mat.emissive.setRGB(em, em * 0.4, em * 0.2);
      });
    }

    // Selection ring & weapon range ring follow mech
    const isSelected = state.selectedIds.has(m.id);
    rig.ring.visible = isSelected;
    if (rig.ring.visible) {
      rig.ring.position.set(m.pos.x, 0.16, m.pos.z);
      rig.ring.rotation.z += dt * 0.6;
    }
    rig.rangeRing.visible = isSelected && state.showRangeRings;
    if (rig.rangeRing.visible) {
      rig.rangeRing.position.set(m.pos.x, 0.12, m.pos.z);
    }
  }

  // Monsters
  for (let i = 0; i < state.monsters.length; i++) {
    const mon = state.monsters[i];
    const rig = mon.rig;

    if (!mon.alive) {
      if (mon.deathProgress < 1) {
        mon.deathProgress = Math.min(1, mon.deathProgress + dt * 1.8);
        rig.root.position.y = -mon.deathProgress * (mon.height * 0.32);
        rig.root.rotation.z = mon.deathProgress * 0.62;
        rig.root.rotation.x = mon.deathProgress * 0.25;
      }
      if (mon.deathProgress < 1 && Math.random() < dt * 4) {
        spawnParticle(
          mon.pos.x + (Math.random() - 0.5) * (mon.isSwarm ? 1.0 : 2.2), 1.0, mon.pos.z + (Math.random() - 0.5) * (mon.isSwarm ? 1.0 : 2.2),
          (Math.random() - 0.5) * 1.2, 2.2, (Math.random() - 0.5) * 1.2,
          false, mon.isSwarm ? 0.45 : 0.9, mon.isSwarm ? 1.2 : 2.4, 0.55, 0x2f2420
        );
      }
      continue;
    }

    mon.lungeOffset = Math.max(0, mon.lungeOffset - dt * 4.2);
    rig.root.position.set(
      mon.pos.x + Math.sin(mon.yaw) * mon.lungeOffset,
      mon.pos.y,
      mon.pos.z + Math.cos(mon.yaw) * mon.lungeOffset
    );
    rig.root.rotation.y = mon.yaw;

    const speed = mon.vel.length();
    const gaitRate = mon.isSwarm ? 1.85 : (mon.type === 'SKITTERHOUND' ? 1.35 : (mon.type === 'SLAGBACK' ? 0.72 : 0.95));
    if (speed > 0.35) {
      mon.walkPhase += dt * (speed * gaitRate);
      for (let k = 0; k < rig.legs.length; k++) {
        const lg = rig.legs[k];
        lg.pivot.rotation.x = Math.sin(mon.walkPhase + lg.phase) * 0.48;
      }
      rig.bodyPivot.position.y = rig.baseBodyY + Math.abs(Math.sin(mon.walkPhase)) * (rig.baseBodyY * 0.13);
      rig.bodyPivot.rotation.z = Math.sin(mon.walkPhase) * 0.08;
      rig.tail.rotation.y = Math.sin(mon.walkPhase * 0.8) * 0.28;
    } else {
      rig.bodyPivot.position.y = rig.baseBodyY + Math.sin(state.elapsed * 2.4 + i) * 0.08;
      rig.bodyPivot.rotation.z *= Math.max(0, 1 - dt * 6);
    }

    // Attack windup / bite / mortar launch animation
    if (mon.windupTimer > 0) {
      rig.headPivot.rotation.x = mon.windupIsMortar ? -0.58 : -0.35;
      rig.jaw.rotation.x = 0.52;
    } else {
      rig.headPivot.rotation.x *= Math.max(0, 1 - dt * 10);
      rig.jaw.rotation.x *= Math.max(0, 1 - dt * 10);
    }

    if (mon.hitFlash > 0) {
      mon.hitFlash = Math.max(0, mon.hitFlash - dt * 5);
      const em = mon.hitFlash * 0.75;
      rig.flashMaterials.forEach(function (mat) {
        mat.emissive.setRGB(em, em * 0.55, em * 0.2);
      });
    }
  }
}
