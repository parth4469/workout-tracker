import {
  AnatomicalMuscle,
  ExerciseAnatomyMapping,
  MuscleActivationLevel,
} from '../../domain/models/workout';
import { ANATOMICAL_MUSCLES } from '../../domain/engines/anatomyEngine';
import { publicAsset } from '../../utils/publicAsset';

export type AnatomyAssetVariant =
  | 'body-front'
  | 'body-back'
  | 'torso-front'
  | 'torso-back'
  | 'lower-front'
  | 'lower-back-legs';

export interface AnatomyAssetConfig {
  variant: AnatomyAssetVariant;
  src: string;
  label: string;
  view: 'front' | 'back';
  width: number;
  height: number;
  /** Muscles physically visible inside this asset crop. */
  availableMuscles: readonly AnatomicalMuscle[];
  /** Optional subtle wrapper transform so full-body front/back share scale & foot baseline. */
  wrapperTransform?: string;
  /** Calibrated SVG muscle region paths in the asset's intrinsic pixel coordinate space. */
  paths: Partial<Record<AnatomicalMuscle, readonly string[]>>;
}

/**
 * Calibrated SVG paths keyed strictly to each PNG asset's intrinsic pixel dimensions
 * (`viewBox="0 0 width height"`). Coordinates are derived directly from measured alpha spans
 * on the transparent illustrations in `public/anatomy/`.
 */
export const ANATOMY_ASSETS: Record<AnatomyAssetVariant, AnatomyAssetConfig> = {
  'body-front': {
    variant: 'body-front',
    src: publicAsset('/anatomy/body-front.png'),
    label: 'Full Body · Front',
    view: 'front',
    width: 1024,
    height: 1536,
    availableMuscles: [
      'chest',
      'front_delts',
      'biceps',
      'forearms',
      'abs',
      'obliques',
      'quads',
      'calves_front',
    ],
    paths: {
      front_delts: [
        'M392 260 C338 258, 286 292, 276 362 C292 394, 326 400, 348 366 C364 332, 378 292, 392 260 Z',
        'M632 260 C686 258, 738 292, 748 362 C732 394, 698 400, 676 366 C660 332, 646 292, 632 260 Z',
      ],
      chest: [
        'M398 272 C436 266, 482 272, 505 288 L504 396 C462 418, 404 416, 374 374 C362 340, 374 294, 398 272 Z',
        'M626 272 C588 266, 542 272, 519 288 L520 396 C562 418, 620 416, 650 374 C662 340, 650 294, 626 272 Z',
      ],
      biceps: [
        'M290 384 C268 426, 260 486, 276 530 C302 520, 334 468, 338 412 Z',
        'M734 384 C756 426, 764 486, 748 530 C722 520, 690 468, 686 412 Z',
      ],
      forearms: [
        'M266 536 C240 570, 214 630, 200 688 L224 694 C246 644, 270 592, 290 546 Z',
        'M758 536 C784 570, 810 630, 824 688 L800 694 C778 644, 754 592, 734 546 Z',
      ],
      abs: [
        'M456 420 L506 420 L506 480 L452 480 Z',
        'M518 420 L568 420 L572 480 L518 480 Z',
        'M454 488 L506 488 L506 546 L454 546 Z',
        'M518 488 L570 488 L570 546 L518 546 Z',
        'M458 554 L506 554 L506 614 L464 614 Z',
        'M518 554 L566 554 L560 614 L518 614 Z',
        'M466 622 L558 622 L532 708 L492 708 Z',
      ],
      obliques: [
        'M378 424 C396 468, 408 544, 442 642 L408 652 C384 568, 372 492, 378 424 Z',
        'M646 424 C628 468, 616 544, 582 642 L616 652 C640 568, 652 492, 646 424 Z',
      ],
      quads: [
        'M386 712 C356 806, 354 926, 392 1022 C412 1024, 434 1020, 448 1012 C476 922, 488 830, 484 756 Z',
        'M638 712 C668 806, 670 926, 632 1022 C612 1024, 590 1020, 576 1012 C548 922, 536 830, 540 756 Z',
      ],
      calves_front: [
        'M370 1146 C350 1218, 352 1308, 378 1380 C392 1382, 404 1380, 414 1374 C436 1296, 440 1212, 424 1146 Z',
        'M654 1146 C674 1218, 672 1308, 646 1380 C632 1382, 620 1380, 610 1374 C588 1296, 584 1212, 600 1146 Z',
      ],
    },
  },

  'body-back': {
    variant: 'body-back',
    src: publicAsset('/anatomy/body-back.png'),
    label: 'Full Body · Back',
    view: 'back',
    width: 1024,
    height: 1536,
    // Align bottom foot baseline (1509 vs 1520) and spanH (1471 vs 1498) to body-front
    wrapperTransform: 'translateY(0.72%) scale(1.018)',
    availableMuscles: [
      'traps',
      'rear_delts',
      'lats',
      'triceps',
      'lower_back',
      'glutes',
      'hamstrings',
      'calves_back',
    ],
    paths: {
      traps: [
        'M468 186 L556 186 L632 276 L512 486 L392 276 Z',
      ],
      rear_delts: [
        'M388 276 C336 278, 298 310, 294 366 C310 390, 340 390, 368 354 Z',
        'M636 276 C688 278, 726 310, 730 366 C714 390, 684 390, 656 354 Z',
      ],
      triceps: [
        'M304 380 C284 424, 278 484, 292 536 C320 522, 352 468, 354 412 Z',
        'M720 380 C740 424, 746 484, 732 536 C704 522, 672 468, 670 412 Z',
      ],
      lats: [
        'M378 346 L496 474 L478 584 L402 544 C372 482, 364 406, 378 346 Z',
        'M646 346 L528 474 L546 584 L622 544 C652 482, 660 406, 646 346 Z',
      ],
      lower_back: [
        'M468 556 L512 528 L556 556 L560 652 L464 652 Z',
      ],
      glutes: [
        'M390 654 C378 726, 396 804, 498 806 L502 690 Z',
        'M634 654 C646 726, 628 804, 526 806 L522 690 Z',
      ],
      hamstrings: [
        'M386 818 C364 902, 368 994, 392 1062 C412 1066, 438 1064, 456 1054 C480 982, 488 902, 486 822 Z',
        'M638 818 C660 902, 656 994, 632 1062 C612 1066, 586 1064, 568 1054 C544 982, 536 902, 538 822 Z',
      ],
      calves_back: [
        'M370 1138 C346 1210, 352 1296, 384 1364 C398 1366, 412 1364, 422 1358 C446 1284, 448 1206, 432 1138 Z',
        'M654 1138 C678 1210, 672 1296, 640 1364 C626 1366, 612 1364, 602 1358 C578 1284, 576 1206, 592 1138 Z',
      ],
    },
  },

  'torso-front': {
    variant: 'torso-front',
    src: publicAsset('/anatomy/torso-front.png'),
    label: 'Torso Detail · Front',
    view: 'front',
    width: 1219,
    height: 1290,
    availableMuscles: ['chest', 'front_delts', 'biceps', 'forearms', 'abs', 'obliques'],
    paths: {
      front_delts: [
        'M414 252 C320 250, 244 310, 236 426 C256 480, 314 488, 354 436 C378 380, 398 312, 414 252 Z',
        'M805 252 C899 250, 975 310, 983 426 C963 480, 905 488, 865 436 C841 380, 821 312, 805 252 Z',
      ],
      chest: [
        'M420 264 C486 254, 560 266, 602 292 L600 472 C532 512, 432 510, 380 436 C362 378, 382 296, 420 264 Z',
        'M799 264 C733 254, 659 266, 617 292 L619 472 C687 512, 787 510, 839 436 C857 378, 837 296, 799 264 Z',
      ],
      biceps: [
        'M246 458 C212 528, 204 628, 228 708 C274 690, 326 604, 334 504 Z',
        'M973 458 C1007 528, 1015 628, 991 708 C945 690, 893 604, 885 504 Z',
      ],
      forearms: [
        'M208 710 C162 764, 130 870, 114 978 L166 986 C198 902, 236 806, 266 724 Z',
        'M1011 710 C1057 764, 1089 870, 1105 978 L1053 986 C1021 902, 983 806, 953 724 Z',
      ],
      abs: [
        'M508 508 L600 508 L600 604 L502 604 Z',
        'M619 508 L711 508 L717 604 L619 604 Z',
        'M504 618 L600 618 L600 714 L506 714 Z',
        'M619 618 L715 618 L713 714 L619 714 Z',
        'M510 728 L600 728 L600 826 L520 826 Z',
        'M619 728 L709 728 L699 826 L619 826 Z',
        'M524 840 L695 840 L682 940 L537 940 Z',
      ],
      obliques: [
        'M380 512 C412 586, 434 720, 488 892 L430 910 C392 770, 372 634, 380 512 Z',
        'M839 512 C807 586, 785 720, 731 892 L789 910 C827 770, 847 634, 839 512 Z',
      ],
    },
  },

  'torso-back': {
    variant: 'torso-back',
    src: publicAsset('/anatomy/torso-back.png'),
    label: 'Torso Detail · Back',
    view: 'back',
    width: 1199,
    height: 1312,
    availableMuscles: ['traps', 'rear_delts', 'lats', 'triceps', 'lower_back'],
    paths: {
      traps: [
        'M516 172 L683 172 L826 320 L600 756 L373 320 Z',
      ],
      rear_delts: [
        'M366 326 C272 330, 200 392, 186 498 C218 544, 286 546, 342 490 Z',
        'M833 326 C927 330, 999 392, 1013 498 C981 544, 913 546, 857 490 Z',
      ],
      triceps: [
        'M198 522 C168 606, 158 716, 182 818 C240 794, 302 694, 310 574 Z',
        'M1001 522 C1031 606, 1041 716, 1017 818 C959 794, 897 694, 889 574 Z',
      ],
      lats: [
        'M340 480 L568 712 L536 926 L396 860 C342 748, 326 606, 340 480 Z',
        'M859 480 L631 712 L663 926 L803 860 C857 748, 873 606, 859 480 Z',
      ],
      lower_back: [
        'M508 866 L600 806 L691 866 L706 1094 L493 1094 Z',
      ],
    },
  },

  'lower-front': {
    variant: 'lower-front',
    src: publicAsset('/anatomy/lower-front.png'),
    label: 'Lower Body · Front',
    view: 'front',
    width: 1024,
    height: 1536,
    availableMuscles: ['quads', 'calves_front'],
    paths: {
      quads: [
        'M314 114 C246 278, 242 478, 306 626 C342 634, 392 632, 424 618 C474 476, 496 306, 488 184 Z',
        'M710 114 C778 278, 782 478, 718 626 C682 634, 632 632, 600 618 C550 476, 528 306, 536 184 Z',
      ],
      calves_front: [
        'M298 796 C260 916, 262 1082, 314 1226 C338 1232, 366 1230, 386 1222 C432 1080, 438 916, 412 796 Z',
        'M726 796 C764 916, 762 1082, 710 1226 C686 1232, 658 1230, 638 1222 C592 1080, 586 916, 612 796 Z',
      ],
    },
  },

  'lower-back-legs': {
    variant: 'lower-back-legs',
    src: publicAsset('/anatomy/lower-back-legs.png'),
    label: 'Posterior Legs · Back',
    view: 'back',
    width: 1024,
    height: 1536,
    // Covers thighs down only — use body-back for glutes or upper posterior regions.
    availableMuscles: ['hamstrings', 'calves_back'],
    paths: {
      hamstrings: [
        'M224 94 C194 260, 202 442, 252 564 C294 574, 346 572, 388 558 C444 422, 464 258, 468 94 Z',
        'M800 94 C830 260, 822 442, 772 564 C730 574, 678 572, 636 558 C580 422, 560 258, 556 94 Z',
      ],
      calves_back: [
        'M238 698 C194 848, 204 1024, 266 1178 C294 1184, 326 1182, 350 1174 C406 1018, 414 846, 392 698 Z',
        'M786 698 C830 848, 820 1024, 758 1178 C730 1184, 698 1182, 674 1174 C618 1018, 610 846, 632 698 Z',
      ],
    },
  },
};

export function getDualSideInfo(mapping: ExerciseAnatomyMapping): {
  hasFront: boolean;
  hasBack: boolean;
  isDual: boolean;
} {
  const all = [...mapping.primaryMuscles, ...mapping.secondaryMuscles];
  const hasFront = all.some((m) => ANATOMICAL_MUSCLES[m]?.view === 'front');
  const hasBack = all.some((m) => ANATOMICAL_MUSCLES[m]?.view === 'back');
  return { hasFront, hasBack, isDual: hasFront && hasBack };
}

export function getPreferredViewForMapping(mapping: ExerciseAnatomyMapping): 'front' | 'back' {
  let frontPrimary = 0;
  let backPrimary = 0;
  let frontSecondary = 0;
  let backSecondary = 0;

  for (const m of mapping.primaryMuscles) {
    if (ANATOMICAL_MUSCLES[m]?.view === 'back') backPrimary++;
    else frontPrimary++;
  }
  for (const m of mapping.secondaryMuscles) {
    if (ANATOMICAL_MUSCLES[m]?.view === 'back') backSecondary++;
    else frontSecondary++;
  }

  if (backPrimary > frontPrimary) return 'back';
  if (frontPrimary > backPrimary) return 'front';
  if (backSecondary > frontSecondary) return 'back';
  return 'front';
}

export function buildActivationMapFromMapping(
  mapping: ExerciseAnatomyMapping
): Partial<Record<AnatomicalMuscle, MuscleActivationLevel>> {
  const out: Partial<Record<AnatomicalMuscle, MuscleActivationLevel>> = {};
  for (const m of mapping.secondaryMuscles) {
    const meta = ANATOMICAL_MUSCLES[m];
    if (!meta) continue;
    out[m] = {
      muscle: m,
      label: meta.label,
      view: meta.view,
      level: 'medium',
      score: 45,
      setsCount: 1,
      volumeLoad: 0,
      isPrimary: false,
    };
  }
  for (const m of mapping.primaryMuscles) {
    const meta = ANATOMICAL_MUSCLES[m];
    if (!meta) continue;
    out[m] = {
      muscle: m,
      label: meta.label,
      view: meta.view,
      level: 'high',
      score: 95,
      setsCount: 1,
      volumeLoad: 0,
      isPrimary: true,
    };
  }
  return out;
}

/**
 * Selects the focused detail asset for a given view and muscle set.
 * Respects asset coverage: `lower-back-legs` only covers thighs down,
 * so any target involving `glutes` or mixed upper/lower regions uses `body-back`.
 */
export function getDetailVariantForMuscles(
  muscles: readonly AnatomicalMuscle[],
  view: 'front' | 'back'
): AnatomyAssetVariant {
  const onView = muscles.filter((m) => ANATOMICAL_MUSCLES[m]?.view === view);
  if (onView.length === 0) return view === 'front' ? 'torso-front' : 'torso-back';

  const hasLower = onView.some((m) => ANATOMICAL_MUSCLES[m]?.region === 'lower');
  const hasUpperOrCore = onView.some(
    (m) => ANATOMICAL_MUSCLES[m]?.region === 'upper' || ANATOMICAL_MUSCLES[m]?.region === 'core'
  );

  if (view === 'back') {
    const hasGlutes = onView.includes('glutes');
    if (hasGlutes || (hasLower && hasUpperOrCore)) return 'body-back';
    if (hasLower) return 'lower-back-legs';
    return 'torso-back';
  }

  if (hasLower && hasUpperOrCore) return 'body-front';
  if (hasLower) return 'lower-front';
  return 'torso-front';
}
