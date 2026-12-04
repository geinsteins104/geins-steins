import React from 'react';
import { motion, MotionConfig } from 'motion/react';

interface CoupleEmbraceLoaderProps {
  message?: string;
}

export const CoupleEmbraceLoader: React.FC<CoupleEmbraceLoaderProps> = ({
  message = 'Menyiapkan undangan spesial untuk Anda...',
}) => {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#F6F4F0] px-6 text-center text-[#1C1917]">
        <div className="relative h-44 w-72 overflow-hidden">
          {/* Subtle warm ground path */}
          <div className="absolute right-6 bottom-5 left-6 h-px bg-[#9A7B4F]/35" />

          {/* Floating Hearts emerging at the embrace point */}
          {[
            { delay: 1.05, x: 186, y: 54, size: 14 },
            { delay: 1.25, x: 204, y: 42, size: 11 },
            { delay: 1.4, x: 174, y: 40, size: 10 },
          ].map((h, i) => (
            <motion.svg
              key={i}
              viewBox="0 0 24 24"
              width={h.size}
              height={h.size}
              className="absolute"
              style={{ left: h.x, top: h.y }}
              initial={{ opacity: 0, y: 12, scale: 0.5 }}
              animate={{
                opacity: [0, 0, 1, 0],
                y: [12, 12, -14, -26],
                scale: [0.5, 0.5, 1.1, 0.9],
              }}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                times: [0, 0.45, 0.72, 1],
                ease: 'easeOut',
              }}
              aria-hidden="true"
            >
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill="#B85D5D"
              />
            </motion.svg>
          ))}

          {/* Girl waiting with open arms on the right, leaning in to embrace */}
          <div className="absolute right-10 bottom-5">
            <motion.svg
              viewBox="0 0 80 110"
              className="h-28 w-20"
              animate={{
                x: [0, 0, -6, 0],
                rotate: [0, 0, -3, 0],
              }}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                times: [0, 0.48, 0.72, 1],
                ease: 'easeInOut',
              }}
              aria-hidden="true"
            >
              {/* Hair & Veil */}
              <path d="M46 18 C58 18 65 30 62 46 C55 42 50 36 46 28 Z" fill="#3F342C" />
              <path d="M52 20 C66 26 70 48 64 68" stroke="#D6C7B2" strokeWidth="2" fill="none" strokeDasharray="3 2" />
              {/* Head */}
              <circle cx="44" cy="22" r="8" fill="#D9A98B" />
              <circle cx="46" cy="20" r="8.2" fill="#3F342C" clipPath="inset(0 0 40% 25%)" />
              {/* Dress */}
              <path d="M38 33 L50 33 L60 88 L26 88 Z" fill="#EDE4D7" stroke="#9A7B4F" strokeWidth="1.4" />
              {/* Open welcoming arms */}
              <motion.path
                d="M39 39 Q26 42 18 36"
                stroke="#D9A98B"
                strokeWidth="4.2"
                strokeLinecap="round"
                fill="none"
                animate={{
                  d: [
                    'M39 39 Q26 42 18 36',
                    'M39 39 Q26 42 18 36',
                    'M39 39 Q24 44 16 47',
                    'M39 39 Q26 42 18 36',
                  ],
                }}
                transition={{
                  duration: 2.4,
                  repeat: Infinity,
                  times: [0, 0.48, 0.72, 1],
                }}
              />
              {/* Feet */}
              <line x1="38" y1="88" x2="36" y2="102" stroke="#D9A98B" strokeWidth="4" strokeLinecap="round" />
              <line x1="48" y1="88" x2="49" y2="102" stroke="#D9A98B" strokeWidth="4" strokeLinecap="round" />
            </motion.svg>
          </div>

          {/* Boy running from left into her embrace */}
          <motion.div
            className="absolute bottom-5 left-5"
            animate={{
              x: [0, 118, 124, 0],
              y: [0, -3, 0, 0],
            }}
            transition={{
              duration: 2.4,
              repeat: Infinity,
              times: [0, 0.52, 0.76, 1],
              ease: 'easeInOut',
            }}
          >
            <svg viewBox="0 0 80 110" className="h-28 w-20" aria-hidden="true">
              {/* Head & Hair */}
              <circle cx="40" cy="20" r="8" fill="#D29E7E" />
              <path d="M32 18 C33 10 47 10 48 18 C44 15 36 15 32 18 Z" fill="#29211B" />
              {/* Jacket / Suit Torso leaning slightly forward */}
              <path d="M32 30 L48 30 L46 64 L31 64 Z" fill="#2C2623" />
              <path d="M40 31 L42 46" stroke="#FAF8F5" strokeWidth="2.2" strokeLinecap="round" />

              {/* Running / Hugging Arms */}
              <motion.path
                d="M46 35 Q58 34 66 28"
                stroke="#2C2623"
                strokeWidth="4.5"
                strokeLinecap="round"
                fill="none"
                animate={{
                  d: [
                    'M46 35 Q56 42 64 34',
                    'M46 35 Q58 32 67 27',
                    'M46 35 Q60 39 68 44',
                    'M46 35 Q56 42 64 34',
                  ],
                }}
                transition={{
                  duration: 2.4,
                  repeat: Infinity,
                  times: [0, 0.45, 0.72, 1],
                }}
              />

              {/* Running Legs alternating */}
              <motion.line
                x1="36"
                y1="64"
                x2="26"
                y2="98"
                stroke="#29211B"
                strokeWidth="5"
                strokeLinecap="round"
                animate={{
                  x2: [24, 46, 35, 24],
                  y2: [96, 98, 102, 96],
                }}
                transition={{
                  duration: 0.45,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
              <motion.line
                x1="42"
                y1="64"
                x2="52"
                y2="98"
                stroke="#3F3630"
                strokeWidth="5"
                strokeLinecap="round"
                animate={{
                  x2: [52, 28, 43, 52],
                  y2: [98, 96, 102, 98],
                }}
                transition={{
                  duration: 0.45,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            </svg>
          </motion.div>
        </div>

        <p className="font-cormorant mt-2 text-xl font-semibold tracking-tight text-stone-800">
          {message}
        </p>
      </div>
    </MotionConfig>
  );
};
