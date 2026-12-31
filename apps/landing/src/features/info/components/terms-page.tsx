import { EmailLink, InfoPage } from './info-page';

export function TermsPage() {
  return (
    <InfoPage title="Terms of Service" path="/terms" updated="2026-12-31">
      <p>
        Rollbound is a logbook for film photographers. By creating an account or
        using it, you agree to these terms.
      </p>

      <h2>Your account</h2>
      <p>
        Give accurate details, keep your password to yourself and tell us if
        someone else has used your account. You are responsible for what is done
        with it.
      </p>

      <h2>What you record</h2>
      <p>
        What you record stays yours. You let us store, process and show it only
        as needed to run the service for you.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Do not break the law with Rollbound, try to reach other people’s data,
        disrupt or overload the service, or get around its security.
      </p>

      <h2>The service</h2>
      <p>
        Rollbound may change, pause or stop. It is provided as it is, without a
        promise that it will always be available or free of errors. Check dates
        and details that matter to you, such as film expiry, and keep your own
        copy of anything you cannot afford to lose.
      </p>

      <h2>Liability</h2>
      <p>
        As far as the law allows, we are not liable for indirect or
        consequential loss, such as lost photographs or lost data. Nothing here
        limits rights that the law does not let us limit.
      </p>

      <h2>Ending</h2>
      <p>
        You can archive or delete your account on the Account screen. We may
        suspend or close an account that breaks these terms.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms. The date above shows the latest version, and
        using Rollbound after a change means you accept it.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms? Email <EmailLink />.
      </p>
    </InfoPage>
  );
}
