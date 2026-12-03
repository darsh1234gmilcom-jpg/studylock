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

type RunnerBackArtProps = {
  character: RunnerCharacter;
  size: number;
};

export function RunnerBackArt({ character, size }: RunnerBackArtProps) {
  const token = character.id.replace(/[^a-zA-Z0-9]/g, "");
  const skinId = `runnerSkin${token}`;
  const jacketId = `runnerJacket${token}`;
  const shortsId = `runnerShorts${token}`;
  const shoeId = `runnerShoes${token}`;

  return (
    <Svg
      width={size}
      height={Math.round(size * 1.34)}
      viewBox="0 0 180 242"
      preserveAspectRatio="xMidYMid meet"
      accessibilityLabel={`الشخصية ${character.name} من الخلف`}
    >
      <Defs>
        <LinearGradient id={skinId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#E4A47D" />
          <Stop offset="100%" stopColor="#A65D48" />
        </LinearGradient>
        <LinearGradient id={jacketId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={character.outfitColor} />
          <Stop offset="100%" stopColor={character.accentColor} />
        </LinearGradient>
        <LinearGradient id={shortsId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={character.shortsColor} />
          <Stop offset="100%" stopColor="#26334B" />
        </LinearGradient>
        <LinearGradient id={shoeId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor={character.shoeColor} />
        </LinearGradient>
      </Defs>

      <Ellipse cx="91" cy="233" rx="46" ry="7" fill="#141923" opacity="0.22" />

      {/* Bent running legs and bright trainers, drawn from behind. */}
      <Path
        d="M72 155 C62 166 55 180 53 193 L39 209 C34 215 38 221 45 219 L70 208 C79 202 91 187 98 174 L94 158Z"
        fill={`url(#${shortsId})`}
        stroke="#273149"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <Path
        d="M105 157 C117 168 124 181 121 193 L113 208 L119 220 C123 227 118 232 111 229 L92 222 C86 219 84 213 89 206 L98 190 L91 174Z"
        fill={`url(#${shortsId})`}
        stroke="#273149"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <Path d="M38 207 C48 204 61 207 70 213 L66 221 L43 229 C36 230 32 225 35 219Z" fill={`url(#${shoeId})`} stroke="#29354A" strokeWidth="3" />
      <Path d="M109 212 C118 209 129 213 135 220 L139 228 C140 233 136 237 130 236 L108 232 C101 231 99 225 103 220Z" fill={`url(#${shoeId})`} stroke="#29354A" strokeWidth="3" />
      <Path d="M39 221 L64 216 M107 228 L133 231" stroke={character.trimColor} strokeWidth="4" strokeLinecap="round" />
      <Path d="M55 190 L66 198 M101 193 L114 198" stroke={character.trimColor} strokeWidth="5" strokeLinecap="round" />

      {/* Arms swing beside a compact runner's jacket. */}
      <Path d="M57 99 C45 103 37 114 34 127 L27 145 C25 152 30 158 36 155 L49 146 L63 122Z" fill={`url(#${skinId})`} stroke="#75483D" strokeWidth="3" />
      <Path d="M54 95 C45 98 39 106 35 116 L50 124 L67 108Z" fill={`url(#${jacketId})`} stroke="#583C52" strokeWidth="3" />
      <Path d="M120 96 C133 91 143 82 148 70 L152 59 C155 52 162 53 165 59 C169 68 165 81 158 94 C151 106 138 116 125 120Z" fill={`url(#${skinId})`} stroke="#75483D" strokeWidth="3" />
      <Path d="M117 94 C126 90 134 87 143 85 L149 100 C141 112 132 119 121 122 L111 108Z" fill={`url(#${jacketId})`} stroke="#583C52" strokeWidth="3" />

      {/* Jacket back, seams and a small carnival pack. */}
      <Path d="M66 91 C75 85 85 82 95 83 C108 83 120 89 127 97 L136 151 C123 164 106 170 89 169 C72 168 57 163 45 152 L54 106 C56 99 60 94 66 91Z" fill={`url(#${jacketId})`} stroke="#583C52" strokeWidth="3.5" strokeLinejoin="round" />
      <Path d="M65 101 C73 108 78 117 79 129 L75 155 L60 151 L55 112Z" fill="#FFFFFF" opacity="0.18" stroke={character.trimColor} strokeWidth="2" />
      <Path d="M116 100 C107 108 102 117 101 129 L106 157 L122 151 L126 112Z" fill="#10233A" opacity="0.18" stroke={character.trimColor} strokeWidth="2" />
      <Path d="M90 105 L90 158" stroke={character.trimColor} strokeWidth="4" strokeLinecap="round" />
      <Path d="M74 113 L90 124 L106 113" fill="none" stroke={character.trimColor} strokeWidth="3" strokeLinejoin="round" />
      <Path d="M69 145 C78 150 102 151 112 145" fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.6" />
      <Path d="M58 111 L68 115 M117 111 L127 107" stroke={character.trimColor} strokeWidth="5" strokeLinecap="round" />
      {character.costumeStyle === "racer" ? (
        <Path d="M72 134 L82 139 M98 139 L109 134" stroke="#FFF3C6" strokeWidth="4" strokeLinecap="round" />
      ) : character.costumeStyle === "stripe" ? (
        <Path d="M62 136 L74 140 M108 140 L121 136 M65 145 L77 149 M105 149 L118 145" stroke={character.trimColor} strokeWidth="3" strokeLinecap="round" />
      ) : character.costumeStyle === "varsity" ? (
        <Path d="M79 98 L90 108 L101 98" fill="none" stroke="#FFF0C2" strokeWidth="3" strokeLinejoin="round" />
      ) : character.costumeStyle === "star" ? (
        <Path d="M90 126 L94 134 L103 135 L96 141 L98 150 L90 145 L82 150 L84 141 L77 135 L86 134Z" fill="#FFE38A" stroke="#8C6337" strokeWidth="1.5" />
      ) : (
        <Path d="M78 97 L90 107 L102 97 M90 108 L90 121" fill="none" stroke={character.trimColor} strokeWidth="3" strokeLinecap="round" />
      )}

      {/* Back of the head and cap; the character faces toward the horizon. */}
      <Path d="M79 77 L78 94 C84 101 98 101 104 94 L103 75Z" fill={`url(#${skinId})`} />
      <Ellipse cx="64" cy="58" rx="8" ry="12" fill="#C78060" stroke="#75483D" strokeWidth="2" />
      <Ellipse cx="117" cy="58" rx="8" ry="12" fill="#C78060" stroke="#75483D" strokeWidth="2" />
      <Path d="M65 49 C66 30 78 22 92 22 C108 22 119 35 118 53 L115 74 C112 90 101 99 91 99 C79 99 68 89 66 74Z" fill={`url(#${skinId})`} stroke="#75483D" strokeWidth="2.5" />
      <Path d="M62 48 C63 29 75 13 93 13 C112 13 124 29 123 48 L117 54 L66 54Z" fill={character.capColor} stroke="#26354C" strokeWidth="3" strokeLinejoin="round" />
      <Path d="M62 49 C76 44 105 43 123 48 L118 59 C104 64 80 62 65 57Z" fill={character.trimColor} stroke="#26354C" strokeWidth="3" strokeLinejoin="round" />
      <Path d="M91 17 L92 47 M76 22 L81 47 M107 22 L102 47" stroke="#FFFFFF" strokeWidth="2" opacity="0.3" />
      <Circle cx="93" cy="21" r="3" fill={character.trimColor} />
    </Svg>
  );
}
