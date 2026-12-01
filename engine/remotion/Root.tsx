import React from 'react';
import {Composition} from 'remotion';
import {StickmanVideo} from './StickmanVideo';
import {VideoSpec, resolution, totalFrames, type VideoSpecInput} from '../schema/scene';
import demo from './demo-spec.json';
import {PaperVideo} from '../paper/PaperVideo';
import type {PaperSpec} from '../paper/types';
import {PaperThumbnail, type ThumbSpec} from '../paper/PaperThumbnail';
import {CharacterSheet, WalkPreview} from '../paper/characters/CharacterSheet';
import {AnimationTest} from '../paper/characters/AnimationTest';

export const RemotionRoot: React.FC = () => (<>
  <Composition
    id="StickmanVideo"
    component={StickmanVideo}
    defaultProps={{spec: demo as unknown as VideoSpecInput}}
    durationInFrames={240} fps={24} width={1280} height={720}
    calculateMetadata={({props}) => {
      const spec = VideoSpec.parse(props.spec);
      return {durationInFrames: totalFrames(spec), fps: spec.format.fps, ...resolution(spec.format)};
    }}
  />
  {/* PAPER BILLIONS — independent editorial style; does not touch StickmanVideo */}
  <Composition
    id="PaperBillions"
    component={PaperVideo}
    defaultProps={{spec: {id: 'empty', title: '', fps: 24, width: 1280, height: 720, duration: 1, scenes: [{id: 's', start: 0, duration: 1, environment: 'paper-studio', camera: [{t: 0, x: 640, y: 360, zoom: 1}], characters: [], graphics: []}], captions: [], audio: {vo: [], sfx: []}} as PaperSpec}}
    durationInFrames={24} fps={24} width={1280} height={720}
    calculateMetadata={({props}) => ({durationInFrames: Math.round(props.spec.duration * props.spec.fps), fps: props.spec.fps, width: props.spec.width, height: props.spec.height})}
  />
  {/* PAPER BILLIONS v2 character design sheets (draft, for approval) */}
  <Composition id="PBCharacterSheet" component={CharacterSheet} defaultProps={{page: 'turnaround'}} durationInFrames={1} fps={24} width={1920} height={1080} />
  <Composition id="PBAnimTest" component={AnimationTest} durationInFrames={720} fps={24} width={1280} height={720} />
  <Composition id="PBWalkPreview" component={WalkPreview} durationInFrames={360} fps={24} width={1920} height={1080} />
  <Composition id="PaperThumbnail" component={PaperThumbnail} durationInFrames={1} fps={24} width={1280} height={720}
    defaultProps={{thumb: {name: 'default', headline_idea: '', why: '', t: 0, scene: {id: 't', environment: 'paper-studio', camera: [{t: 0, x: 640, y: 360, zoom: 1}], characters: [], graphics: []}, headline: {text: 'PAPER BILLIONS', x: 60, y: 60}} as ThumbSpec}} />
</>);
