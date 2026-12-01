/**
 * Character animation test (v2 rig) in the boardroom set, 24 fps.
 * A walk in · B natural stop · C turn to camera · D explain · E point at the chart · F sit behind the table ·
 * G pick up a document · H handshake · I surprise reaction · J walk away.
 */
import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {C, FONT, W, H} from '../style';
import {PaperDefs, PaperGrade, layerTransform, DEPTH} from '../PaperScene';
import {environment} from '../Environments';
import {Chart} from '../graphics';
import {track} from '../timeline';
import {CAST_V2} from './CharacterAnatomy';
import {CharacterModel} from './CharacterModel';
import {perform, type PerfTrack} from './PerformanceController';
import {WALK_STYLES} from './WalkCycle';

const PX = 72, GY = 640;
export const VICTOR: PerfTrack = {
  id: 'victor', d: CAST_V2.victor, px: PX, groundY: GY, x: -140,
  moves: [{t0: 0.3, t1: 3.9, x0: -140, x1: 420, style: 'normal'}, {t0: 11.4, t1: 12.9, x0: 0, x1: 520, style: 'normal'}, {t0: 19.2, t1: 21.0, x0: 0, x1: 990, style: 'confident'}, {t0: 26.0, t1: 30.0, x0: 0, x1: -260, style: 'normal'}],
  facing: [{t: 0, th: 90}, {t: 4.5, th: 15, dur: 0.8}, {t: 8.3, th: 60, dur: 0.5}, {t: 10.9, th: 90, dur: 0.5}, {t: 13.0, th: 5, dur: 0.6}, {t: 18.6, th: 90, dur: 0.6}, {t: 25.2, th: -90, dur: 0.75}],
  acts: [
    {t: 5.3, do: 'explain', dur: 2.8},
    {t: 8.7, do: 'point', dur: 2.0, target: [960, 250]},
    {t: 13.7, do: 'sit', dur: 1.1},
    {t: 15.0, do: 'pickup', dur: 2.3, target: [600, 552]},
    {t: 17.6, do: 'stand', dur: 1.0},
    {t: 21.4, do: 'handshake', dur: 2.2, target: [1078, 418]},
    {t: 24.15, do: 'surprised', dur: 1.2},
  ],
  expr: [{t: 0, is: 'confident'}, {t: 5.2, is: 'confident'}, {t: 8.6, is: 'determined'}, {t: 13.0, is: 'neutral'}, {t: 15.4, is: 'thinking'}, {t: 21.2, is: 'happy'}, {t: 24.15, is: 'shocked'}, {t: 25.4, is: 'worried'}],
};
export const RUTH: PerfTrack = {
  id: 'ruth', d: CAST_V2.ruth, px: PX, groundY: GY, x: 1460,
  moves: [{t0: 15.6, t1: 19.0, x0: 1460, x1: 1170, style: 'confident'}],
  facing: [{t: 0, th: -90}, {t: 26.4, th: -40, dur: 0.6}],
  acts: [
    {t: 21.45, do: 'handshake', dur: 2.15, target: [1078, 418]},
    {t: 23.5, do: 'phone', dur: 1.8},
    {t: 26.6, do: 'look', dur: 2.5},
  ],
  expr: [{t: 0, is: 'neutral'}, {t: 19.0, is: 'confident'}, {t: 21.3, is: 'happy'}, {t: 23.5, is: 'determined'}, {t: 26.0, is: 'suspicious'}],
};
const CAM = [{t: 0, x: 380, y: 400, zoom: 1.15}, {t: 3.6, x: 430, y: 380, zoom: 1.35}, {t: 5.2, x: 450, y: 330, zoom: 1.6}, {t: 8.4, x: 660, y: 320, zoom: 1.3},
  {t: 11.4, x: 520, y: 380, zoom: 1.25}, {t: 14.2, x: 540, y: 390, zoom: 1.55}, {t: 17.6, x: 700, y: 380, zoom: 1.2}, {t: 21.2, x: 1075, y: 370, zoom: 1.6},
  {t: 24.0, x: 1075, y: 340, zoom: 1.8}, {t: 26.4, x: 760, y: 380, zoom: 1.2}, {t: 30, x: 480, y: 380, zoom: 1.05}];
const BEATS: [number, string][] = [[0.3, 'A · WALK'], [3.9, 'B · STOP'], [4.5, 'C · TURN TO CAMERA'], [5.3, 'D · EXPLAIN'], [8.7, 'E · POINT AT CHART'], [13.7, 'F · SIT'], [15.0, 'G · PICK UP DOCUMENT'], [21.4, 'H · HANDSHAKE'], [24.1, 'I · SURPRISE'], [26.0, 'J · WALK AWAY']];

/** heel-strike times for footstep sound (phase crossings of 0 and 0.5) */
function steps(tr: PerfTrack): number[] {
  const out: number[] = [];
  for (const m of tr.moves) {
    const step = WALK_STYLES[m.style ?? 'normal'].step, pxs = tr.px * tr.d.scale;
    let prev = 0;
    const sx = perform(tr, m.t0 - 0.001).x;
    for (let t = m.t0; t <= m.t1; t += 1 / 48) {
      const u = Math.min(1, (t - m.t0) / (m.t1 - m.t0)), k = (1 - Math.cos(Math.PI * u)) / 2;
      const dist = Math.abs(m.x1 - sx) * k / pxs;
      const ph = Math.floor((dist / (2 * step)) * 2);
      if (ph > prev) out.push(t); prev = ph;
    }
  }
  return out;
}
const STEP_TIMES = [...steps(VICTOR), ...steps(RUTH)];

export const AnimationTest: React.FC = () => {
  const f = useCurrentFrame(), t = f / 24;
  const cam = track(CAM, t, ['x', 'y', 'zoom']) as {x: number; y: number; zoom: number};
  const env = environment('boardroom', t);
  const v = perform(VICTOR, t), r = perform(RUTH, t);
  const docTaken = t > 15.55;
  const beat = [...BEATS].reverse().find(([bt]) => t >= bt);
  const chartDraw: [number, number] = [8.9, 10.6];
  return (
    <AbsoluteFill style={{background: C.paper}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <PaperDefs />
        <g transform={layerTransform(cam, DEPTH.bg)}>{env.bg}</g>
        <g transform={layerTransform(cam, DEPTH.mid)} filter="url(#pb-shadow)">{env.mid}
          <svg x={760} y={120} width={400} height={250} viewBox="0 0 400 250"><rect width={400} height={250} fill="#1f2a38" />
            <Chart g={{type: 'chart', layer: 'screen', x: 18, y: 16, w: 364, h: 218, data: [10, 12, 11, 15, 14, 19, 18, 24, 28, 27, 35, 41], draw: chartDraw, label: 'REVENUE', note: 'ILLUSTRATIVE', count: {from: 0.4, to: 2.6, prefix: '$', suffix: 'B', decimals: 1}}} t={t} /></svg>
        </g>
        <g transform={layerTransform(cam, DEPTH.main)}>
          {env.main}
          <g filter="url(#pb-shadow)">
            <CharacterModel d={CAST_V2.ruth} pose={r.pose} theta={r.theta} x={r.x} groundY={GY} px={PX} id="ruth" />
            <CharacterModel d={CAST_V2.victor} pose={v.pose} theta={v.theta} x={v.x} groundY={GY} px={PX} id="victor" />
          </g>
        </g>
        <g transform={layerTransform(cam, DEPTH.fg)} filter="url(#pb-shadow)">{env.fg}
          {!docTaken && <g transform="translate(578,546) rotate(4)"><rect width={44} height={14} fill={C.card} stroke={C.ink} strokeWidth={2} /><path d="M5,5 h32 M5,9 h24" stroke={C.ink} strokeWidth={1.2} /></g>}
        </g>
        <PaperGrade mood="warm" t={t} />
        {beat && <g transform="translate(40,40)"><rect width={beat[1].length * 13 + 30} height={38} fill={C.card} stroke={C.ink} strokeWidth={2.5} /><rect width={7} height={38} fill={C.red} />
          <text x={20} y={26} fontFamily={FONT.head} fontWeight={800} fontSize={19} fill={C.ink} letterSpacing={1.5}>{beat[1]}</text></g>}
        <text x={1240} y={700} textAnchor="end" fontFamily={FONT.body} fontWeight={700} fontSize={14} fill={C.inkSoft}>PAPER BILLIONS · character rig v2 test · DRAFT</text>
      </svg>
      {STEP_TIMES.map((st, i) => <Sequence key={i} from={Math.round(st * 24)}><Audio src={staticFile(`paper/ANIMTEST/step${i % 3}.wav`)} volume={0.5} /></Sequence>)}
      <Audio src={staticFile('paper/ANIMTEST/music.wav')} volume={(fr) => 0.16 * interpolate(fr, [0, 24, 690, 720], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
    </AbsoluteFill>
  );
};
