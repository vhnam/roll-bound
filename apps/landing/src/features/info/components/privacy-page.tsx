import { EmailLink, InfoPage } from './info-page';

export function PrivacyPage() {
  return (
    <InfoPage title="Privacy" path="/privacy">
      <p className="text-muted-foreground">
        Last updated: <time dateTime="2026-12-22">December 22, 2026</time>
      </p>
      <p>
        Rollbound is a logbook for film photographers. This page says what it
        stores about you and what you can do about it.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>
          Your account: name, email address and language. A password is stored
          only as a hash.
        </li>
        <li>
          If you sign in with Google: your name, email address, profile picture
          and the identifiers and tokens that Google returns for sign-in.
        </li>
        <li>
          What you record: cameras, lenses, mounts, film stocks, rolls, labs,
          scanners, scan details and your notes. Image files are not uploaded.
        </li>
        <li>
          For each sign-in session: your IP address and browser user agent.
        </li>
      </ul>

      <h2>Why we store it</h2>
      <p>
        To run your logbook, sign you in, send password reset emails, keep the
        service secure and answer you when you ask for help.
      </p>

      <h2>Cookies and browser storage</h2>
      <p>
        Cookies keep you signed in and remember your language and sidebar. Your
        browser also stores your theme and unfinished forms. Rollbound uses no
        advertising or analytics cookies.
      </p>

      <h2>Who else handles it</h2>
      <p>
        The providers that host the service, store its database and deliver its
        email process data for us. Google does when you use Google sign-in.
      </p>

      <h2>Keeping and deleting</h2>
      <ul>
        <li>We keep your data while you have an account.</li>
        <li>
          Archiving your account keeps the data. Signing in again restores it.
        </li>
        <li>
          Deleting your account, on the Account screen, removes your account and
          everything it owns. This cannot be undone. Copies can remain in
          backups until those backups expire.
        </li>
      </ul>

      <h2>Your choices</h2>
      <p>
        To get a copy of your data, correct it or delete it, or to ask anything
        about privacy, email <EmailLink />.
      </p>
    </InfoPage>
  );
}
