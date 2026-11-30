export default function HeroFestivalScene() {
  return (
    <div className="relative w-full max-w-lg transition-transform duration-300 ease-out">
      {/* Soft ambient glow halo */}
      <div className="pointer-events-none absolute -inset-3 rounded-[2.5rem] bg-gradient-to-tr from-[#FFDBCA] via-[#DDE1FF] to-[#6FFBEE]/40 blur-xl opacity-70" />

      {/* Tactile Card Container */}
      <div className="relative rounded-3xl bg-white p-3.5 shadow-2xl border border-[#E7E1DC]">
        <div className="flex items-center justify-between px-3 py-2 mb-2 bg-[#F9F2ED] rounded-2xl border border-[#E7E1DC]">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#BA1A1A]" />
            <span className="w-3 h-3 rounded-full bg-[#FD761A]" />
            <span className="w-3 h-3 rounded-full bg-[#00704C]" />
          </div>
        </div>

        <div className="w-full aspect-[6/5] rounded-2xl shadow-inner border border-[#E7E1DC] overflow-hidden block">
          <svg
            className="w-full h-full select-none"
            viewBox="0 0 600 500"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Animated outdoor music and cultural festival stage illustration"
          >
            <defs>
              <linearGradient id="ofSkyGrad" x1="0%" x2="0%" y1="0%" y2="100%">
                <stop offset="0%" stopColor="#FFF2DE" />
                <stop offset="60%" stopColor="#FFE0B2" />
                <stop offset="100%" stopColor="#FED7AA" />
              </linearGradient>
              <linearGradient
                id="ofHillGrad1"
                x1="0%"
                x2="100%"
                y1="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
              <linearGradient
                id="ofHillGrad2"
                x1="0%"
                x2="100%"
                y1="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient
                id="ofBeam1"
                x1="0%"
                x2="50%"
                y1="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#FCD34D" stopOpacity="0" />
              </linearGradient>
              <linearGradient
                id="ofBeam2"
                x1="100%"
                x2="50%"
                y1="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#F472B6" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#F472B6" stopOpacity="0" />
              </linearGradient>
              <filter
                id="ofSoftGlow"
                height="140%"
                width="140%"
                x="-20%"
                y="-20%"
              >
                <feGaussianBlur result="blur" stdDeviation="8" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            <rect fill="url(#ofSkyGrad)" height="500" rx="28" width="600" />

            <g className="of-sun-ray">
              <circle cx="490" cy="90" fill="#FBBF24" opacity="0.3" r="38" />
              <line
                stroke="#F59E0B"
                strokeLinecap="round"
                strokeWidth="4"
                x1="490"
                x2="490"
                y1="35"
                y2="20"
              />
              <line
                stroke="#F59E0B"
                strokeLinecap="round"
                strokeWidth="4"
                x1="490"
                x2="490"
                y1="145"
                y2="160"
              />
              <line
                stroke="#F59E0B"
                strokeLinecap="round"
                strokeWidth="4"
                x1="435"
                x2="420"
                y1="90"
                y2="90"
              />
              <line
                stroke="#F59E0B"
                strokeLinecap="round"
                strokeWidth="4"
                x1="545"
                x2="560"
                y1="90"
                y2="90"
              />
              <line
                stroke="#F59E0B"
                strokeLinecap="round"
                strokeWidth="4"
                x1="451"
                x2="440"
                y1="51"
                y2="40"
              />
              <line
                stroke="#F59E0B"
                strokeLinecap="round"
                strokeWidth="4"
                x1="529"
                x2="540"
                y1="129"
                y2="140"
              />
              <line
                stroke="#F59E0B"
                strokeLinecap="round"
                strokeWidth="4"
                x1="451"
                x2="440"
                y1="129"
                y2="140"
              />
              <line
                stroke="#F59E0B"
                strokeLinecap="round"
                strokeWidth="4"
                x1="529"
                x2="540"
                y1="51"
                y2="40"
              />
            </g>

            <circle cx="490" cy="90" fill="#F59E0B" r="28" />
            <circle cx="482" cy="85" fill="#1C1A17" r="3" />
            <circle cx="498" cy="85" fill="#1C1A17" r="3" />
            <path
              d="M482 96 Q490 104 498 96"
              fill="none"
              stroke="#1C1A17"
              strokeLinecap="round"
              strokeWidth="2.5"
            />

            <g className="of-floating-cloud" opacity="0.95">
              <path
                d="M70 120 C70 100, 95 95, 110 105 C120 90, 150 90, 160 105 C175 100, 195 115, 190 130 C190 145, 70 145, 70 120 Z"
                fill="#FFFFFF"
              />
              <path
                d="M330 80 C330 65, 350 60, 362 70 C372 58, 395 58, 404 70 C416 65, 432 76, 428 90 C428 100, 330 100, 330 80 Z"
                fill="#FFFFFF"
                opacity="0.85"
              />
            </g>

            <g className="of-balloon">
              <g transform="translate(130, 60) scale(0.65)">
                <path
                  d="M40 0 C70 0, 80 40, 60 70 C50 85, 45 95, 40 95 C35 95, 30 85, 20 70 C0 40, 10 0, 40 0 Z"
                  fill="#EF4444"
                />
                <path
                  d="M40 0 C52 0, 58 40, 48 70 C43 85, 41 95, 40 95 C39 95, 37 85, 32 70 C22 40, 28 0, 40 0 Z"
                  fill="#FBBF24"
                />
                <path
                  d="M40 0 C45 0, 46 40, 43 70 C41 85, 40.5 95, 40 95 C39.5 95, 39 85, 37 70 C34 40, 35 0, 40 0 Z"
                  fill="#3B82F6"
                />
                <line
                  stroke="#78350F"
                  strokeWidth="1.5"
                  x1="33"
                  x2="33"
                  y1="95"
                  y2="108"
                />
                <line
                  stroke="#78350F"
                  strokeWidth="1.5"
                  x1="47"
                  x2="47"
                  y1="95"
                  y2="108"
                />
                <rect
                  fill="#B45309"
                  height="15"
                  rx="3"
                  stroke="#78350F"
                  strokeWidth="1.5"
                  width="20"
                  x="30"
                  y="108"
                />
              </g>
            </g>

            <g className="of-bunting">
              <path
                d="M-10 40 Q150 75 300 45 Q450 75 610 35"
                fill="none"
                stroke="#475569"
                strokeDasharray="3 3"
                strokeWidth="2"
              />
              <polygon fill="#EF4444" points="40,50 65,54 52,80" />
              <polygon fill="#F59E0B" points="90,58 115,62 102,88" />
              <polygon fill="#10B981" points="140,63 165,65 152,92" />
              <polygon fill="#3B82F6" points="190,63 215,62 202,90" />
              <polygon fill="#8B5CF6" points="240,58 265,54 252,82" />
              <polygon fill="#EC4899" points="290,50 315,50 302,76" />
              <polygon fill="#F59E0B" points="340,52 365,56 352,82" />
              <polygon fill="#10B981" points="390,60 415,64 402,90" />
              <polygon fill="#3B82F6" points="440,63 465,62 452,88" />
            </g>

            <path
              d="M-20 340 Q120 230 310 280 Q480 320 620 250 L620 520 L-20 520 Z"
              fill="url(#ofHillGrad1)"
            />
            <path
              d="M-20 380 Q180 300 380 340 Q520 370 620 320 L620 520 L-20 520 Z"
              fill="url(#ofHillGrad2)"
            />

            <g>
              <rect fill="#78350F" height="25" rx="3" width="10" x="58" y="270" />
              <polygon fill="#047857" points="63,220 38,260 88,260" />
              <polygon fill="#065F46" points="63,240 43,275 83,275" />
              <rect
                fill="#78350F"
                height="30"
                rx="3"
                width="12"
                x="520"
                y="260"
              />
              <polygon fill="#047857" points="526,200 495,250 557,250" />
              <polygon fill="#065F46" points="526,225 500,265 552,265" />
              <rect
                fill="#78350F"
                height="20"
                rx="2"
                width="8"
                x="475"
                y="280"
              />
              <polygon fill="#10B981" points="479,235 455,275 503,275" />
            </g>

            <g transform="translate(70, 230)">
              <polygon fill="#F43F5E" points="70,0 20,70 120,70" />
              <polygon fill="#FFFFFF" points="70,0 45,70 60,70 70,0" />
              <polygon fill="#FFFFFF" points="70,0 80,70 95,70 70,0" />
              <polygon fill="#FBBF24" points="68,0 72,0 72,-15 68,-15" />
              <polygon fill="#FBBF24" points="72,-15 88,-10 72,-5" />
              <path d="M60 70 Q70 45 80 70 Z" fill="#881337" />
            </g>

            <g>
              <g className="of-sweep-l">
                <polygon
                  fill="url(#ofBeam1)"
                  points="220,210 130,0 260,0"
                  style={{ mixBlendMode: "screen" }}
                />
              </g>
              <g className="of-sweep-r">
                <polygon
                  fill="url(#ofBeam2)"
                  points="380,210 340,0 470,0"
                  style={{ mixBlendMode: "screen" }}
                />
              </g>
              <path
                d="M190 350 L190 220 Q300 170 410 220 L410 350 Z"
                fill="#1E293B"
              />
              <path
                d="M200 225 Q300 180 400 225"
                fill="none"
                stroke="#F59E0B"
                strokeLinecap="round"
                strokeWidth="6"
              />
              <circle
                cx="230"
                cy="216"
                fill="#F43F5E"
                filter="url(#ofSoftGlow)"
                r="6"
              />
              <circle
                cx="270"
                cy="204"
                fill="#FBBF24"
                filter="url(#ofSoftGlow)"
                r="6"
              />
              <circle
                cx="330"
                cy="204"
                fill="#10B981"
                filter="url(#ofSoftGlow)"
                r="6"
              />
              <circle
                cx="370"
                cy="216"
                fill="#3B82F6"
                filter="url(#ofSoftGlow)"
                r="6"
              />
              <polygon
                fill="#334155"
                points="180,340 420,340 440,375 160,375"
                stroke="#0F172A"
                strokeWidth="3"
              />
              <rect fill="#0F172A" height="35" rx="6" width="280" x="160" y="375" />

              <g className="of-speaker-beat">
                <rect
                  fill="#0F172A"
                  height="65"
                  rx="5"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  width="26"
                  x="195"
                  y="275"
                />
                <circle
                  cx="208"
                  cy="293"
                  fill="#1E293B"
                  r="8"
                  stroke="#F59E0B"
                  strokeWidth="2"
                />
                <circle
                  cx="208"
                  cy="322"
                  fill="#1E293B"
                  r="9"
                  stroke="#F59E0B"
                  strokeWidth="2"
                />
                <rect
                  fill="#0F172A"
                  height="65"
                  rx="5"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  width="26"
                  x="379"
                  y="275"
                />
                <circle
                  cx="392"
                  cy="293"
                  fill="#1E293B"
                  r="8"
                  stroke="#F59E0B"
                  strokeWidth="2"
                />
                <circle
                  cx="392"
                  cy="322"
                  fill="#1E293B"
                  r="9"
                  stroke="#F59E0B"
                  strokeWidth="2"
                />
              </g>

              <rect
                fill="#64748B"
                height="45"
                rx="4"
                stroke="#0F172A"
                strokeWidth="2"
                width="80"
                x="260"
                y="295"
              />
              <ellipse cx="282" cy="295" fill="#0F172A" rx="14" ry="4" />
              <ellipse cx="318" cy="295" fill="#0F172A" rx="14" ry="4" />
              <circle cx="282" cy="295" fill="#EF4444" r="3" />
              <circle cx="318" cy="295" fill="#3B82F6" r="3" />

              <g>
                <rect
                  fill="#F97316"
                  height="35"
                  rx="8"
                  width="24"
                  x="288"
                  y="260"
                />
                <circle cx="300" cy="245" fill="#FDE047" r="13" />
                <path
                  d="M285 245 C285 230, 315 230, 315 245"
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="4"
                />
                <circle cx="286" cy="246" fill="#3B82F6" r="4.5" />
                <circle cx="314" cy="246" fill="#3B82F6" r="4.5" />
                <rect fill="#1E293B" height="5" rx="1.5" width="6" x="292" y="242" />
                <rect fill="#1E293B" height="5" rx="1.5" width="6" x="302" y="242" />
                <line
                  stroke="#1E293B"
                  strokeWidth="1.5"
                  x1="298"
                  x2="302"
                  y1="244"
                  y2="244"
                />
                <path
                  d="M296 252 Q300 255 304 252"
                  fill="none"
                  stroke="#1C1A17"
                  strokeWidth="1.5"
                />
                <g className="of-speaker-beat">
                  <path
                    d="M288 266 Q272 250 274 235"
                    fill="none"
                    stroke="#FDE047"
                    strokeLinecap="round"
                    strokeWidth="5"
                  />
                  <path
                    d="M312 266 Q328 250 326 235"
                    fill="none"
                    stroke="#FDE047"
                    strokeLinecap="round"
                    strokeWidth="5"
                  />
                </g>
              </g>

              <g className="of-note-1">
                <path
                  d="M260 240 L260 220 L275 224 L275 244 M260 230 L275 234"
                  fill="none"
                  stroke="#EF4444"
                  strokeLinecap="round"
                  strokeWidth="3"
                />
                <circle cx="256" cy="242" fill="#EF4444" r="5" />
                <circle cx="271" cy="246" fill="#EF4444" r="5" />
              </g>
              <g className="of-note-2">
                <path
                  d="M335 235 L335 215 L348 219 L348 239 M335 225 L348 229"
                  fill="none"
                  stroke="#8B5CF6"
                  strokeLinecap="round"
                  strokeWidth="3"
                />
                <circle cx="331" cy="237" fill="#8B5CF6" r="4.5" />
                <circle cx="344" cy="241" fill="#8B5CF6" r="4.5" />
              </g>
            </g>

            <g className="of-crowd-row-2">
              <circle cx="100" cy="410" fill="#FBBF24" r="14" />
              <path d="M82 460 Q100 425 118 460 Z" fill="#6366F1" />
              <circle cx="145" cy="400" fill="#F472B6" r="15" />
              <path d="M125 460 Q145 415 165 460 Z" fill="#059669" />
              <circle cx="450" cy="405" fill="#FCD34D" r="15" />
              <path d="M430 460 Q450 420 470 460 Z" fill="#DC2626" />
              <circle cx="495" cy="395" fill="#BAE6FD" r="14" />
              <path d="M475 460 Q495 410 515 460 Z" fill="#EA580C" />
            </g>

            <g className="of-crowd-row-1">
              <g transform="translate(60, 420)">
                <path d="M0 60 Q18 20 36 60 Z" fill="#2563EB" />
                <circle cx="18" cy="18" fill="#FED7AA" r="15" />
                <path d="M6 14 Q18 4 30 14" fill="#92400E" />
                <path
                  d="M8 35 Q-5 15 2 0"
                  fill="none"
                  stroke="#FED7AA"
                  strokeLinecap="round"
                  strokeWidth="5"
                />
              </g>
              <g transform="translate(180, 410)">
                <path d="M0 70 Q22 25 44 70 Z" fill="#EC4899" />
                <circle cx="22" cy="18" fill="#FDE047" r="16" />
                <circle cx="22" cy="12" fill="#1C1A17" opacity="0.9" r="18" />
                <circle cx="22" cy="19" fill="#FDE047" r="14" />
                <path
                  d="M8 40 Q-4 15 0 -4"
                  fill="none"
                  stroke="#FDE047"
                  strokeLinecap="round"
                  strokeWidth="5.5"
                />
                <path
                  d="M36 40 Q48 15 44 -4"
                  fill="none"
                  stroke="#FDE047"
                  strokeLinecap="round"
                  strokeWidth="5.5"
                />
                <circle cx="0" cy="-5" fill="#FBBF24" r="6" />
                <circle cx="0" cy="-5" fill="#EF4444" r="2.5" />
              </g>
              <g transform="translate(285, 415)">
                <path d="M0 65 Q18 22 36 65 Z" fill="#0D9488" />
                <circle cx="18" cy="18" fill="#FBBF24" r="14" />
                <path d="M7 14 Q18 5 29 14" fill="#B45309" />
                <path
                  d="M10 38 L14 12"
                  stroke="#FBBF24"
                  strokeLinecap="round"
                  strokeWidth="4.5"
                />
                <path
                  d="M26 38 L22 12"
                  stroke="#FBBF24"
                  strokeLinecap="round"
                  strokeWidth="4.5"
                />
                <rect
                  fill="#1E293B"
                  height="15"
                  rx="2"
                  stroke="#38BDF8"
                  strokeWidth="1.5"
                  width="10"
                  x="13"
                  y="2"
                />
                <rect
                  fill="#38BDF8"
                  filter="url(#ofSoftGlow)"
                  height="9"
                  width="6"
                  x="15"
                  y="4"
                />
              </g>
              <g transform="translate(380, 410)">
                <path d="M0 70 Q20 20 40 70 Z" fill="#F59E0B" />
                <circle cx="20" cy="18" fill="#FED7AA" r="15" />
                <path d="M8 12 Q20 2 32 12" fill="#7C2D12" />
                <path
                  d="M30 35 Q45 10 40 -8"
                  fill="none"
                  stroke="#FED7AA"
                  strokeLinecap="round"
                  strokeWidth="5.5"
                />
                <circle cx="40" cy="-10" fill="#FED7AA" r="4" />
              </g>
              <g transform="translate(480, 420)">
                <path d="M0 60 Q20 20 40 60 Z" fill="#8B5CF6" />
                <circle cx="20" cy="18" fill="#FCD34D" r="15" />
                <path d="M9 13 Q20 4 31 13" fill="#1E293B" />
                <path
                  d="M12 35 Q-2 15 4 -2"
                  fill="none"
                  stroke="#FCD34D"
                  strokeLinecap="round"
                  strokeWidth="5"
                />
                <path
                  d="M4 -2 Q-10 -15 2 -25"
                  fill="none"
                  stroke="#EC4899"
                  strokeLinecap="round"
                  strokeWidth="3"
                />
              </g>
            </g>

            <g opacity="0.85">
              <circle cx="80" cy="330" fill="#EC4899" r="4" />
              <rect
                fill="#F59E0B"
                height="4"
                rx="1.5"
                transform="rotate(25 150 280)"
                width="7"
                x="150"
                y="280"
              />
              <circle cx="220" cy="260" fill="#10B981" r="3.5" />
              <rect
                fill="#3B82F6"
                height="4"
                rx="1"
                transform="rotate(-30 360 250)"
                width="6"
                x="360"
                y="250"
              />
              <circle cx="430" cy="270" fill="#F43F5E" r="4" />
              <rect
                fill="#FBBF24"
                height="4"
                rx="1.5"
                transform="rotate(45 490 320)"
                width="8"
                x="490"
                y="320"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
