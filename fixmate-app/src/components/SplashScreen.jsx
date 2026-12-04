import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const TAGLINE_WORDS = ['Verified', 'Home', '&', 'Roadside', 'Dispatch'];
const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
const RIPPLE_DELAYS = [0, 0.22, 0.44];
const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

export default function SplashScreen({ visible, onDone }) {
  const reduced = useReducedMotion();
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!visible) return undefined;
    const holdMs = reduced ? 480 : 1650;
    const finish = () => onDoneRef.current?.();
    const timer = setTimeout(finish, holdMs);
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, reduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="fixmate-splash"
          className="fm-splash-overlay"
          onClick={() => onDoneRef.current?.()}
          role="status"
          aria-label="Loading FixMate"
          data-testid="fixmate-splash"
          initial={{ opacity: 1 }}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: 0.25 } }
              : { opacity: 0, transition: { duration: 0.38, ease: EASE_OUT_EXPO } }
          }
        >
          <div className="fm-splash-grid" aria-hidden="true" />

          <motion.div
            className="fm-splash-stage"
            exit={reduced ? undefined : { scale: 0.96, y: -8, transition: { duration: 0.32, ease: EASE_OUT_EXPO } }}
          >
            <div className="fm-splash-emblem-slot">
              {!reduced &&
                RIPPLE_DELAYS.map((delay, idx) => (
                  <motion.span
                    key={idx}
                    className="fm-splash-ripple"
                    aria-hidden="true"
                    initial={{ scale: 0.55, opacity: 0.55 }}
                    animate={{ scale: 1.72, opacity: 0 }}
                    transition={{
                      duration: 1.45,
                      delay,
                      repeat: Infinity,
                      repeatDelay: 0.18,
                      ease: EASE_OUT_EXPO,
                    }}
                  />
                ))}

              {!reduced &&
                SPARK_ANGLES.map((deg) => (
                  <motion.span
                    key={deg}
                    aria-hidden="true"
                    className="fm-splash-spark"
                    style={{ rotate: deg }}
                    initial={{ opacity: 0, scaleX: 0, x: 0 }}
                    animate={{
                      opacity: [0, 1, 0],
                      scaleX: [0.3, 1.1, 0.2],
                      x: [28, 48, 56],
                    }}
                    transition={{ duration: 0.5, delay: 0.12, ease: EASE_OUT_EXPO }}
                  />
                ))}

              <motion.img
                src="/app-icon-512.png"
                alt=""
                className="fm-splash-icon"
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.54, y: 20, rotate: -10 }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0, rotate: 0 }}
                transition={
                  reduced
                    ? { duration: 0.2 }
                    : { type: 'spring', stiffness: 340, damping: 18, mass: 0.85 }
                }
              />
            </div>

            <motion.div
              className="fm-splash-logo-wrap"
              initial={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: 10, scale: 0.92, clipPath: 'inset(0 100% 0 0)', filter: 'blur(4px)' }
              }
              animate={
                reduced
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, scale: 1, clipPath: 'inset(0 0% 0 0)', filter: 'blur(0px)' }
              }
              transition={
                reduced
                  ? { duration: 0.2 }
                  : { duration: 0.48, delay: 0.08, ease: EASE_OUT_EXPO }
              }
            >
              <img src="/fixmate-logo.png?v=2" alt="FixMate" className="fm-splash-logo" />
              {!reduced && (
                <motion.span
                  aria-hidden="true"
                  className="fm-splash-sheen"
                  initial={{ backgroundPosition: '130% 0%' }}
                  animate={{ backgroundPosition: '-130% 0%' }}
                  transition={{ duration: 0.72, delay: 0.36, ease: [0.25, 1, 0.5, 1] }}
                />
              )}
            </motion.div>

            <p className="fm-splash-sub" aria-label="Verified Home & Roadside Dispatch">
              {TAGLINE_WORDS.map((word, idx) => (
                <motion.span
                  key={idx}
                  style={{ display: 'inline-block', marginRight: idx === TAGLINE_WORDS.length - 1 ? 0 : 5 }}
                  initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={
                    reduced
                      ? { duration: 0.15 }
                      : { duration: 0.36, delay: 0.22 + idx * 0.05, ease: EASE_OUT_EXPO }
                  }
                >
                  {word}
                </motion.span>
              ))}
            </p>

            <div className="fm-splash-track" aria-hidden="true">
              <motion.div
                className="fm-splash-fill"
                initial={{ scaleX: reduced ? 1 : 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: reduced ? 0.2 : 1.28, delay: 0.08, ease: EASE_OUT_EXPO }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
