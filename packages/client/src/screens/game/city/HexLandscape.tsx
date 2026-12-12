import { memo } from 'react';
import type { MapScale } from './mapModel';

// Fixed locations on the printed map, in the same kilometre grid as the roads.
// A negative scale mirrors a grove or a field while keeping the horizon level.
const LOCATIONS: Record<string, readonly [number, number, number][]> = {
  hill: [[160, 134, .72], [272, 279, -.9], [668, 109, .95], [790, 218, .92],
    [381, 378, .85], [306, 522, -.68], [689, 436, .94], [760, 550, .8],
    [414, 715, .79], [492, 830, -.82], [692, 964, .94], [890, 878, -.9]],
  wheat: [[145, 277, .8], [302, 360, .88], [438, 299, 1], [448, 399, -.66],
    [267, 584, -.68], [299, 676, .74], [723, 604, .82], [570, 718, .78],
    [232, 803, .8], [558, 834, -.77], [685, 823, .95], [916, 814, -.77],
    [856, 935, .94], [604, 1018, -.83], [218, 1026, .99], [321, 1008, -.81],
    [397, 1070, .8], [224, 1104, -.62], [462, 1145, 1.08], [612, 1126, -.86]],
  vines: [[134, 221, .84], [350, 281, -.77], [364, 327, .71],
    [344, 566, .73], [697, 364, .76], [702, 479, -.7], [373, 817, .88],
    [429, 873, -.84], [519, 895, .86], [778, 954, -.93], [746, 1024, .72],
    [874, 1006, .86], [486, 1096, -.8]],
  pine: [[124, 177, -.79], [194, 238, .88], [122, 346, 1.11], [298, 216, -.61],
    [308, 427, .79], [527, 213, -.87], [599, 114, -.69], [844, 104, .79], [886, 180, 1.02],
    [908, 229, -.77], [850, 260, .84], [758, 288, -.69], [756, 358, .67],
    [816, 506, .67], [954, 618, -.81], [953, 720, -.75], [753, 774, -.68],
    [858, 823, .91], [923, 922, 1.06], [821, 995, -.8], [941, 980, .85],
    [754, 1073, -.8], [644, 1059, .8], [600, 879, -.88], [313, 728, -.78], [241, 877, .72]],
  oak: [[103, 415, -.68], [174, 528, .8], [467, 351, .7], [638, 186, -.77],
    [840, 156, .72], [711, 219, .66], [507, 457, -.73], [615, 367, .83], [615, 475, .9],
    [710, 688, .87], [246, 678, -.77], [213, 735, .79], [466, 746, .9],
    [302, 847, .68], [465, 912, -.8], [768, 866, -.87], [820, 887, .87],
    [570, 971, .73], [693, 1087, -.68], [474, 1060, .69]],
  hamlet: [[140, 309, .65], [412, 344, .8], [281, 549, .78], [684, 153, -.76],
    [741, 404, -.8], [791, 596, .76], [354, 697, -.79], [427, 833, .83],
    [614, 828, .8], [772, 909, .84], [686, 1008, -.78], [313, 973, .69], [400, 1111, .77]],
  mill: [[223, 409, .93], [557, 421, -.91], [274, 1092, .92]],
  beacon: [[893, 81, .94]],
  summit: [[855, 308, .72], [923, 348, 1.05], [811, 401, -.8], [844, 451, .98],
    [949, 460, -.88], [943, 516, .92], [845, 552, -.94], [926, 564, -.71]],
};

/** Scenery only. One SVG definition per illustration and no additional hit targets. */
export const HexLandscape = memo(function HexLandscape({ uid, proj, rich }: {
  uid: string;
  proj: MapScale;
  rich: boolean;
}) {
  const name = (id: string) => 'landscape-' + uid + '-' + id;
  return <g className="hx-landscape" aria-hidden="true" pointerEvents="none" strokeLinecap="round" strokeLinejoin="round"
    transform={`translate(${proj.px(0)} ${proj.py(0)}) scale(${proj.scale})`}>
    <defs>
      <g id={name('pine')} stroke="#3b6956" strokeWidth="2">
        <path d="M-23 9H21M-16 13h8m10 1h11M-15 2v7M13 1v8" />
        <path d="M-23 4l8-21 8 21Zm25 0 11-27L24 4Z" fill="#85a06d" />
        <path d="M-13 7l7-14h-4l8-19L6-7H3L10 7Z" fill="#538768" />
        <path d="M-2-13v19M-16-9l-3 9M12-13 8 0" fill="none" stroke="#bfd599" />
      </g>
      <g id={name('oak')} stroke="#53744a" strokeWidth="2.2">
        <path d="M-22 8H23M-14 3v5M14 3v5M-5 12h10" />
        <path d="M-15 3C-28 3-24-11-18-11Q-16-20-8-13C-1-8-4 3-15 3ZM14 3C2 4 2-10 10-10Q15-21 22-10Q30 2 14 3Z" fill="#b9c773"/>
        <path d="M-1 5C-14 5-16-11-9-13Q-4-29 5-16C14-13 13 3-1 5Z" fill="#80a05c"/>
        <path d="M-7-10Q-6-16-1-16M-18-7l2-2" stroke="#dce8a2" fill="none"/>
      </g>
      <g id={name('hill')}>
        <path d="M-41 8Q-21-19 0-5Q15-28 42 8" fill="#b6c285" stroke="#6b8a60" strokeWidth="2.3" />
        <path d="M-34 7Q-16-15 6 5M3 0Q15-19 34 3" fill="none" stroke="#e8e4a6" strokeWidth="3" />
        <path d="M-28 12h13M24 13h8M-5 8h23" stroke="#7d9060" strokeWidth="1.7" />
      </g>
      <g id={name('wheat')} stroke="#bc924e" strokeWidth="1.6">
        <path d="M-37-9L-4-20L7 9L-26 20Z" fill="#eed078" />
        <path d="M0-20L30-16L37 12L11 9Z" fill="#d9b866" />
        <path d="M-30-10l10 27m-3-30 10 28m-3-30L-6 13M-10-17 1 11M5-14l26 4M7-8l26 4M9-2l25 4M11 4l24 4"
          fill="none" stroke="#fdf0a7" strokeWidth="2.6" />
        <path d="M-9 20q24-9 43-3M20 21h9" fill="none" />
      </g>
      <g id={name('vines')} fill="none">
        <path d="M-30 2Q-10-16 31-4L21 16Q-2 5-24 19Z" fill="#ddcc88" />
        <path d="M-26 3Q-23 11-24 16M-18-1q4 5 4 13M-10-3q4 6 5 12M-2-5q6 7 6 14M7-5q6 5 6 14M15-5q7 6 7 16"
          stroke="#78915a" strokeWidth="4.3" />
        <path d="M-30-2Q-7-22 26-10M-2-14q15-5 30 1" stroke="#a9ac65" strokeWidth="2" />
        <path d="M29 2Q20 4 29-20Q38 3 29 2Z" fill="#527b59" stroke="#436748" strokeWidth="2" />
      </g>
      <g id={name('hamlet')} stroke="#6b6548" strokeWidth="2">
        <path d="M-25 10h52M-15 14h10m15 0h8M16-12v20" />
        <path d="M13-3q3-29 7 0Z" fill="#63845d"/>
        <path d="M-12 8V-7l10-9 10 9V8Zm-8 1V1l6-6 7 6v8Zm24 0V0l8-6 8 6v9Z" fill="#fff3cd"/>
        <path d="M-15-6L-2-18 11-6ZM-22 2l8-8 9 8ZM1 1l11-9 11 9Z" fill="#c77348"/>
        <path d="M-2 0V7M-14 6V7M12 5V7" strokeWidth="3" />
      </g>
      <g id={name('mill')} stroke="#665f45" strokeWidth="2">
        <path d="M-25 16h52m-42 5h14m13-1h8M-9 16-6-9H6L10 16Z" fill="#fff0ca"/>
        <path d="M-10-9 0-19 10-9Z" fill="#b35938"/>
        <path d="M-19-20 19 2M-11 10 11-28" />
        <path d="M-19-20l9 5M19 2l-9-5M-11 10l5-9M11-28l-5 9" strokeWidth="5" strokeLinecap="butt"/>
        <path d="M0 9v6" strokeWidth="4"/>
        <circle cy="-9" r="3" fill="#f3c64d"/>
      </g>
      <g id={name('beacon')} stroke="#575949" strokeWidth="2">
        <path d="M-20 9h43m-33 5h11m7 0h7M-9 9l4-29h10l4 29ZM-5-26H5v6H-5Z" fill="#fff6db" />
        <path d="M-8-26l8-7 8 7ZM-7-8h14l1 7H-8Z" fill="#c45538"/>
        <path d="M-9-19H9M0 5v3M-12-24l-8-2M12-24l8-2" strokeWidth="3"/>
      </g>
      <g id={name('summit')} stroke="#4e6864" strokeWidth="2">
        <path d="M-36 13-21-9-10 3 19-16 37 13Z" fill="#c1c3ac" />
        <path d="M-26 16-6-17 1-27 8-20 27 16Z" fill="#dbd6bc"/>
        <path d="M1-27 8-20 27 16H13L5 3 0 7 4-6Z" fill="#859f9d" stroke="none"/>
        <path d="M-11-8 1-27 8-20 14-9 7-11 4-7 0-12-5-7Z" fill="#fffbeb" />
        <path d="M-16 11l6-9m-1 10 3-4m-23 11h18m11 1h18m10-1h7" fill="none" strokeWidth="1.6" />
      </g>
    </defs>

    {/* Broad washes lie between the road junctions, thinner on economic lenses. */}
    <g opacity={rich ? .59 : .16}>
      <path fill="#bacf88" d="M92 264Q131 111 188 118T241 211Q226 355 142 403Q62 369 92 264Z
        M486 218Q523 114 623 91T758 116Q704 229 652 243Q569 263 486 218Z
        M782 79Q919 21 925 171T864 293Q784 312 742 216Z
        M673 321L791 357Q760 441 806 458L663 539Q576 452 673 321Z
        M312 761Q429 743 486 775Q405 702 346 634Q298 654 224 638Z
        M485 975L686 915Q802 807 899 816T946 1014Q856 1006 735 1093T485 975Z" />
      <path fill="#eed795" d="M269 202Q369 274 482 272Q593 253 431 402Q241 513 227 330Z
        M654 609Q710 493 808 502T836 637L704 723Q617 781 563 735Q635 705 654 609Z
        M309 789Q562 828 675 745L639 900Q477 995 373 875Z
        M198 981L241 877L264 953Q370 902 430 1015L590 993Q722 1001 649 1134L409 1161Q256 1178 198 981Z" />
      <path fill="#b9c9b6" d="M790 332L850 285L930 295L972 360L978 520L952 600L885 622L830 565L800 470Z"/>
    </g>
    <g opacity={rich ? 1 : .5}>
      {Object.entries(LOCATIONS).map(([id, stamps]) => stamps.map(([x, y, scale], i) =>
        <use key={id + i} href={'#' + name(id)} transform={`translate(${x} ${y}) scale(${scale} ${Math.abs(scale)})`} />))}
    </g>
  </g>;
});
