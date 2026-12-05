import * as stylex from '@stylexjs/stylex';
import { Meter as MeterRoot, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@ui-sdk/react/meter';
import { Progress as ProgressRoot, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from '@ui-sdk/react/progress';
import type { ReactNode } from 'react';
import { easing } from '../tokens/motion.stylex';
import { colors, font, media, space, text } from '../tokens/tokens.stylex';

const spin = stylex.keyframes({ to: { transform: 'rotate(1turn)' } });

const styles = stylex.create({
  // iOS's activity indicator, as a ring with a gap: one rotating element, transform only
  spinner: {
    display: 'inline-block',
    flexShrink: 0,
    boxSizing: 'border-box',
    width: '1em',
    height: '1em',
    borderRadius: 999,
    borderWidth: 2,
    borderStyle: 'solid',
    borderColor: 'currentColor',
    borderTopColor: 'transparent',
    opacity: 0.7,
    animationName: spin,
    animationDuration: { default: '0.8s', [media.still]: '2.4s' },
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
  },
  root: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: space.sm, minWidth: 0 },
  // a narrow row cuts the label short rather than running it into the value
  label: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', fontSize: text.footnote, color: colors.muted },
  value: { fontSize: text.footnote, color: colors.muted, fontVariantNumeric: 'tabular-nums', fontFamily: font.sans },
  track: {
    gridColumnStart: 1,
    gridColumnEnd: -1,
    position: 'relative',
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.idleSoft,
    overflow: 'hidden',
  },
  // the fill is a full-width bar slid in from the left by the value: transform only
  fill: {
    position: 'absolute',
    inset: 0,
    borderRadius: 999,
    backgroundColor: colors.accentFill,
    transitionProperty: 'transform',
    transitionDuration: { default: easing.toastMs, [media.still]: '0s' },
    transitionTimingFunction: easing.toast,
  },
  progress: { transform: 'translateX(calc(var(--progress-value, 0%) - 100%))' },
  meter: { transform: 'translateX(calc(var(--meter-value, 0%) - 100%))' },
  ok: { backgroundColor: colors.ok },
  warn: { backgroundColor: colors.warn },
  bad: { backgroundColor: colors.bad },
});

/** Something is working with no amount to show. Name it with `label` when nothing around it says what. */
export function Spinner({ label }: { label?: string }) {
  return (
    <span
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...stylex.props(styles.spinner)}
    />
  );
}

/** How far a task has got (UI SDK's progress). `value` null means under way, amount unknown. */
export function Progress({ value, label }: { value: number | null; label: ReactNode }) {
  return (
    <ProgressRoot value={value} {...stylex.props(styles.root)}>
      <ProgressLabel {...stylex.props(styles.label)}>{label}</ProgressLabel>
      <ProgressValue {...stylex.props(styles.value)} />
      <ProgressTrack {...stylex.props(styles.track)}>
        <ProgressIndicator {...stylex.props(styles.fill, styles.progress)} />
      </ProgressTrack>
    </ProgressRoot>
  );
}

/** A measured amount in a known range, like disk use (UI SDK's meter). The fill turns amber, then red, near full. */
export function Meter({
  value,
  label,
  warnAt = 75,
  badAt = 90,
}: {
  value: number;
  label: ReactNode;
  warnAt?: number;
  badAt?: number;
}) {
  const tone = value >= badAt ? styles.bad : value >= warnAt ? styles.warn : styles.ok;
  return (
    <MeterRoot value={value} {...stylex.props(styles.root)}>
      <MeterLabel {...stylex.props(styles.label)}>{label}</MeterLabel>
      <MeterValue {...stylex.props(styles.value)} />
      <MeterTrack {...stylex.props(styles.track)}>
        <MeterIndicator {...stylex.props(styles.fill, styles.meter, tone)} />
      </MeterTrack>
    </MeterRoot>
  );
}
