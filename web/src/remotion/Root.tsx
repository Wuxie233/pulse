import { Composition } from "remotion";
import { PulseHackathonDemo } from "./PulseHackathonDemo";

export function RemotionRoot() {
  return (
    <Composition
      id="PulseHackathonDemo"
      component={PulseHackathonDemo}
      durationInFrames={3600}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{}}
    />
  );
}
