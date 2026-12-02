/**
 * Follow-camera skip and the lot mark.
 * Status color only: run, queue, hold, down. No decorative accent.
 */

export const FOLLOW_SKIP_GAP = 0.55;

export function followMotionPending({ tween = null, follow = false, followGap = 0 } = {}) {
  if (tween) return true;
  if (follow === "lot" || follow === true || follow === "crane") return Number(followGap) > FOLLOW_SKIP_GAP;
  return false;
}

export function followSkipPose(motion = {}) {
  if (!followMotionPending(motion)) return null;
  if (motion.tween?.toP && motion.tween?.toT) {
    return {
      position: motion.tween.toP.slice(0, 3),
      look: motion.tween.toT.slice(0, 3),
    };
  }
  const crane = motion.follow === "crane";
  const target = crane ? motion.craneTarget : motion.lotTarget;
  const offset = crane ? motion.craneOffset : motion.lotOffset;
  if (!target || !offset || target.length < 3 || offset.length < 3) return null;
  return {
    position: [target[0] + offset[0], target[1] + offset[1], target[2] + offset[2]],
    look: [target[0], target[1], target[2]],
  };
}

const MARK = {
  hold: 0xb42332,
  queue: 0xa97820,
  run: 0x1c7a45,
  idle: 0x243028,
};

/** Lot mark color. Hold and down share the stop color. Run and queue stay apart. */
export function lotBeaconColor(status, eq) {
  if (status === "HOLD" || status === "SCRAP" || eq === "DOWN") return MARK.hold;
  if (status === "QUEUE" || eq === "ASSIST") return MARK.queue;
  if (status === "RUN" || eq === "RUN") return MARK.run;
  return MARK.idle;
}
