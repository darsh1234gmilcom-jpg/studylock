import React from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";
import type { RunnerCharacter } from "../../lib/charactersShop";

type CartoonRunnerArtProps = {
  character: RunnerCharacter;
  size?: number;
};

export function CartoonRunnerArt({ character, size = 92 }: CartoonRunnerArtProps) {
  const token = character.id.replace(/[^a-zA-Z0-9]/g, "");
  const skinId = `skin${token}`;
  const jacketId = `jacket${token}`;
  const shortsId = `shorts${token}`;
  const shoeId = `shoe${token}`;

  return (
    <Svg
      width={size}
      height={Math.round(size * 1.45)}
      viewBox="0 0 180 260"
      preserveAspectRatio="xMidYMid meet"
      accessibilityLabel={`رسم كرتوني لشخصية ${character.name} بالكاب والنظارة`}
    >
      <Defs>
        <LinearGradient id={skinId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#F1B18A" />
          <Stop offset="100%" stopColor="#A95B3D" />
        </LinearGradient>
        <LinearGradient id={jacketId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={character.outfitColor} />
          <Stop offset="100%" stopColor={character.accentColor} />
        </LinearGradient>
        <LinearGradient id={shortsId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={character.shortsColor} />
          <Stop offset="100%" stopColor="#17233F" />
        </LinearGradient>
        <LinearGradient id={shoeId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor={character.shoeColor} />
        </LinearGradient>
      </Defs>

      <Ellipse cx="91" cy="247" rx="53" ry="7" fill="#10233A" opacity="0.2" />

      {/* Running legs and shorts */}
      <Path
        d="M80 158 C72 169 65 184 59 198 L39 216 C35 220 38 226 44 226 L71 216 C82 210 96 194 105 181 L111 166Z"
        fill={`url(#${shortsId})`}
        stroke="#17233F"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <Path
        d="M99 160 C112 167 122 178 120 190 L112 211 L119 226 C122 233 117 238 110 235 L91 229 C84 225 83 218 88 211 L98 193 L88 176Z"
        fill={`url(#${shortsId})`}
        stroke="#17233F"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <Path d="M42 211 C51 207 63 208 72 214 L68 222 L43 231 C37 232 33 228 36 222Z" fill={`url(#${shoeId})`} stroke="#26354C" strokeWidth="3" />
      <Path d="M106 218 C116 214 128 218 134 225 L139 234 C140 239 136 243 130 242 L105 238 C99 237 97 231 101 226Z" fill={`url(#${shoeId})`} stroke="#26354C" strokeWidth="3" />
      <Path d="M40 224 L65 220 M106 234 L134 237" stroke={character.trimColor} strokeWidth="3" strokeLinecap="round" />
      <Path d="M54 202 L65 208 M101 201 L114 207" stroke={character.trimColor} strokeWidth="5" strokeLinecap="round" />

      {/* Arms, posed as a lively sprint */}
      <Path d="M58 100 C47 105 39 116 35 130 L28 148 C26 155 31 160 37 157 L49 148 L61 126Z" fill={`url(#${skinId})`} stroke="#75432F" strokeWidth="2.5" />
      <Path d="M51 96 C42 99 37 107 34 116 L48 124 L65 107Z" fill={`url(#${jacketId})`} stroke="#773E40" strokeWidth="2.5" />
      <Path d="M119 96 C131 92 142 84 147 72 L151 62 C153 56 160 56 163 61 C168 69 165 83 158 94 C151 106 137 116 124 119Z" fill={`url(#${skinId})`} stroke="#75432F" strokeWidth="2.5" />
      <Path d="M116 95 C124 91 132 89 140 87 L146 101 C139 112 131 118 120 121 L111 108Z" fill={`url(#${jacketId})`} stroke="#773E40" strokeWidth="2.5" />
      <Path d="M151 66 C155 59 160 59 163 64 M153 72 L164 70" stroke="#75432F" strokeWidth="2.5" strokeLinecap="round" />

      {/* Jacket and bright undershirt */}
      <Path d="M65 91 C75 85 86 82 96 83 C108 84 119 88 126 96 L135 151 C122 164 107 170 89 169 C71 168 57 163 46 152 L54 106 C56 99 60 94 65 91Z" fill={`url(#${jacketId})`} stroke="#773E40" strokeWidth="3" strokeLinejoin="round" />
      <Path d="M78 91 L91 104 L105 89 L111 152 C101 159 82 159 71 152Z" fill="#F7C846" stroke="#9C7330" strokeWidth="2" />
      <Path d="M91 103 L91 155" stroke={character.trimColor} strokeWidth="4" strokeLinecap="round" />
      <Path d="M58 111 L69 115 M116 111 L128 107" stroke={character.trimColor} strokeWidth="5" strokeLinecap="round" />
      {character.costumeStyle === "racer" ? (
        <Path d="M58 132 L70 137 M113 136 L126 131" stroke="#FFF1A8" strokeWidth="4" strokeLinecap="round" />
      ) : character.costumeStyle === "stripe" ? (
        <Path d="M58 138 L71 141 M111 141 L125 137 M62 145 L74 148 M109 148 L122 145" stroke={character.trimColor} strokeWidth="3" strokeLinecap="round" />
      ) : character.costumeStyle === "varsity" ? (
        <Path d="M78 91 L91 105 L105 90" fill="none" stroke="#FFF0C2" strokeWidth="3" strokeLinejoin="round" />
      ) : character.costumeStyle === "star" ? (
        <Path d="M119 124 L122 130 L129 131 L124 136 L125 143 L119 139 L113 143 L114 136 L109 131 L116 130Z" fill="#FFE38A" stroke="#8C6337" strokeWidth="1.5" />
      ) : (
        <Path d="M119 124 L122 131 L129 133 L122 136 L119 143 L116 136 L109 133 L116 131Z" fill="#FFE38A" stroke="#8C6337" strokeWidth="1.5" />
      )}
      <Path d="M70 160 C81 165 103 166 119 159" stroke="#F7C846" strokeWidth="4" strokeLinecap="round" />

      {/* Neck, ears, smiling face */}
      <Path d="M78 77 L77 94 C83 101 99 101 105 94 L103 76Z" fill={`url(#${skinId})`} />
      <Ellipse cx="63" cy="59" rx="8" ry="12" fill="#C97C59" stroke="#75432F" strokeWidth="2" />
      <Ellipse cx="119" cy="59" rx="8" ry="12" fill="#C97C59" stroke="#75432F" strokeWidth="2" />
      <Path d="M65 48 C66 31 78 23 92 23 C108 23 119 35 118 53 L115 76 C112 91 101 100 90 100 C78 100 68 89 66 76Z" fill={`url(#${skinId})`} stroke="#75432F" strokeWidth="2.5" />
      <Path d="M81 81 C87 86 98 86 104 80" fill="none" stroke="#6D352E" strokeWidth="3" strokeLinecap="round" />
      <Path d="M84 83 C90 86 96 86 101 83" fill="none" stroke="#FFF4DF" strokeWidth="2" strokeLinecap="round" />
      <Circle cx="74" cy="75" r="4" fill="#E98975" opacity="0.55" />
      <Circle cx="108" cy="75" r="4" fill="#E98975" opacity="0.55" />

      {/* Cap and glossy cartoon sunglasses */}
      <Path d="M63 49 C62 30 75 14 93 14 C112 14 124 29 124 48 L118 54 L66 54Z" fill={character.capColor} stroke="#26354C" strokeWidth="3" strokeLinejoin="round" />
      <Path d="M60 47 C79 41 111 42 136 51 C131 59 114 62 94 59 C78 58 67 55 60 52Z" fill={character.trimColor} stroke="#26354C" strokeWidth="3" strokeLinejoin="round" />
      <Path d="M66 58 Q77 54 88 58 L87 70 Q77 75 68 69Z" fill={character.lensColor} stroke="#18233A" strokeWidth="3" />
      <Path d="M94 58 Q106 54 117 58 L115 69 Q106 75 95 70Z" fill={character.lensColor} stroke="#18233A" strokeWidth="3" />
      <Path d="M87 61 Q91 58 95 61" fill="none" stroke="#18233A" strokeWidth="3" strokeLinecap="round" />
      <Path d="M70 60 L80 58 M99 60 L109 58" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <Path d="M84 17 C90 12 98 12 104 16" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
    </Svg>
  );
}
