import appStore from './assets/app-store.webp';
import testFlightDark from './assets/testflight-dark.webp';
import testFlightLight from './assets/testflight-light.webp';

/** Apple's own icons for the App Store and TestFlight, for the Downloads page. */

/** Only where the App Store can help, like the button under it. */
export function AppStoreIcon() {
  return <img className="store-icon app-store-only" src={appStore} width="88" height="88" alt="" />;
}

/** TestFlight's icon has a light and a dark version; CSS shows the one for the page's theme. */
export function TestFlightIcon() {
  return (
    <>
      <img className="store-icon light-only" src={testFlightLight} width="56" height="56" alt="" />
      <img className="store-icon dark-only" src={testFlightDark} width="56" height="56" alt="" />
    </>
  );
}
