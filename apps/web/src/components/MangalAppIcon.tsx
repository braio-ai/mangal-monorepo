// The production icon, as GitHub shows the Mangal app, whatever this build's channel.
import appIconUrl from "../../../../assets/prod/mangal-black-web-apple-touch-180.png";

export function MangalAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}
