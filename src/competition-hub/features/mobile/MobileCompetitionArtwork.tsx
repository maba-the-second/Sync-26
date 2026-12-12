import React from 'react';
import type { SyncEventId } from '../../components/EventCardsGrid';
import Silk from '../../components/SilkBackground';
import GradientBlinds from '../../components/GradientBlindsBackground';
import Beams from '../../components/BeamsBackground';
import GradientWaves from '../../components/GradientWavesBackground';
import Topography from '../../components/TopographyBackground';
import PrismaticBurst from '../../components/PrismaticBurstBackground';
import GradientAsciiVisual from '../../components/GradientAsciiVisual';
import AcidSquares from '../../components/AcidSquaresBackground';
import CrystalizedIotVisual from '../../components/CrystalizedIotVisual';
import {
  LOGO_BLINDS_COLORS,
  ODYSSEY_COLORS,
  WEB_ASCII_COLORS,
} from './mobileConfig';

interface MobileCompetitionArtworkProps {
  competitionId: SyncEventId;
  isFullscreen?: boolean;
}

const MobileCompetitionArtwork: React.FC<MobileCompetitionArtworkProps> = ({
  competitionId,
  isFullscreen = false,
}) => {
  switch (competitionId) {
    case 'graphic-design':
      return (
        <Silk
          color="#f97316"
          sheenColor="#f20000"
          speed={18}
          scale={1}
          rotation={0}
          sheen={0.5}
          depth={0.5}
          glow={0.3}
          noiseIntensity={0}
          mouseInteraction={false}
          clickRipple={false}
          intro
          ripple={0.35}
          wave={1}
          variation={0}
          interactionStrength={0.6}
          fade={0}
          lightMode={false}
        />
      );
    case 'logo-design':
      return (
        <GradientBlinds
          gradientColors={LOGO_BLINDS_COLORS}
          angle={20}
          blindCount={14}
          blindMinWidth={48}
          spotlightRadius={0.64}
          shine={0.55}
          relief={0.5}
          glow={0.19}
          sway={0.35}
          hoverTilt={0.3}
          clickEffect="none"
          noise={0.25}
          spotlightSoftness={1}
          spotlightOpacity={1}
          shineDirection="left"
          lightColor="#818CF8"
          speed={1}
          perspective={0}
          gradientSpeed={0}
          distortAmount={12}
          mirrorGradient={false}
          mouseDampening={0.15}
          idle="drift"
          intro
          lightMode={false}
        />
      );
    case 'video-editing':
      return (
        <Beams
          color="#E38BFF"
          backgroundColor="#120521"
          beamWidth={isFullscreen ? 96 : 52}
          rotation={-28}
          speed={1.05}
          glow={isFullscreen ? 0.95 : 1.15}
          waveLength={isFullscreen ? 220 : 115}
          depth={1.35}
          sharpness={0.52}
          twist={0.45}
          fillLight={0.55}
          brightness={isFullscreen ? 2.0 : 2.35}
          grain={0.22}
          variation={0}
          mouseInteraction={false}
          mouseStrength={0.5}
          fade={0}
          opacity={1}
          intro
          lightMode={false}
        />
      );
    case 'game-design':
      return (
        <GradientWaves
          horizonColor="#00b9ff"
          waveColor="#00edff"
          crestColor="#FFFFFF"
          speed={0.55}
          amplitude={2.4}
          relief={1}
          lightAngle={120}
          mouseInteraction={false}
          swellOnClick={false}
          lightMode={false}
          waveScale={0.6}
          waveRatio={0.9}
          swell={32}
          turbulence={20}
          tilt={isFullscreen ? 64 : 58}
          zoom={1}
          height={5.5}
          fogDepth={15}
          sheen={0}
          brightness={1.18}
          opacity={1}
          grain={0.18}
          quality="medium"
          intro
          parallaxStrength={0.3}
          mouseStrength={0.3}
          paused={false}
          dpr={1.5}
        />
      );
    case 'aspect':
      return (
        <Topography
          color="#d98b18"
          lineCount={22}
          lineWidth={isFullscreen ? 1.45 : 1.55}
          elevation={1}
          foreground={0.2}
          tilt={isFullscreen ? 32 : 28}
          speed={0.25}
          direction="forward"
          glow={0.75}
          depthOfField={0.3}
          fog={0.3}
          hoverEffect="lift"
          clickEffect="none"
          majorLines
          scale={1}
          detail={0.35}
          morph={0.2}
          brightness={1.35}
          markers="none"
          glitch={0}
          opacity={1}
          mouseInteraction={false}
          mouseRadius={1}
          mouseStrength={0.4}
          trail={0.2}
          lightMode={false}
          intro
        />
      );
    case 'odyssey':
      return (
        <PrismaticBurst
          colors={ODYSSEY_COLORS}
          animationType="rotate3d"
          intensity={1.7}
          speed={0.5}
          zoom={1}
          rayWidth={1}
          twist={0}
          mouseInteraction={false}
          clickBurst={false}
          intro
          rayCount={0}
          distort={0}
          flow={0}
          centerFade={1}
          glow={0}
          grain={0.6}
          mouseStrength={0.3}
          hoverDampness={0.25}
          fade={0}
          lightMode={false}
        />
      );
    case 'web-design':
      return (
        <GradientAsciiVisual
          colors={WEB_ASCII_COLORS}
          shape="horizon"
          characters=" =+xX0S8#@"
          cellSize={isFullscreen ? 14 : 11}
          density={0.92}
          glyphOpacity={0.95}
          glow={0.45}
          depthOfField={0}
          flicker={0.2}
          softness={isFullscreen ? 0.72 : 0.62}
          scale={1}
          flow={0.45}
          speed={1}
          gradientOpacity={1}
          grain={0.06}
          variation={0}
          mouseInteraction={false}
          scrambleRadius={0.1}
          clickEffect="none"
          flipHorizontal={!isFullscreen}
          intro
          lightMode={false}
        />
      );
    case 'algorithm':
      return (
        <AcidSquares
          color="#083a46"
          accentColor="#22d3ee"
          secondaryColor="#022828"
          tileSize={1}
          gap={0.09}
          roundness={0.25}
          rotation={35}
          waves={1}
          pulse={1}
          lighting="split"
          tilt={0.7}
          grain={0.12}
          intro
          mouseInteraction={false}
          softness={0.5}
          bulge={0.67}
          gloss={0.6}
          waveScale={0.85}
          speed={0.6}
          shape="square"
          pulseSpeed={0.45}
          pulseSpacing={1}
          pulseWidth={1}
          pulseOrigin="center"
          brightness={1.15}
          zoom={1}
          depth={10}
          fade={0}
          opacity={1}
          hoverEffect="none"
          mouseStrength={0.5}
          mouseRadius={0.35}
          pulseOnClick={false}
          detail="low"
          lightMode={false}
        />
      );
    case 'iot-innovation':
    default:
      return <CrystalizedIotVisual />;
  }
};

export default React.memo(MobileCompetitionArtwork);
