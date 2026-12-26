import { EmailLink, InfoPage } from './info-page';

export function SupportPage() {
  return (
    <InfoPage title="Support" path="/support">
      <p>
        Questions, problems and feedback are all welcome. Email <EmailLink />.
      </p>

      <h2>Reporting a problem</h2>
      <p>
        Say what you were doing, what you expected and what happened instead,
        and name your browser. A screenshot helps. Never send your password.
      </p>

      <h2>Common questions</h2>
      <ul>
        <li>
          Forgot your password? Choose “Forgot password?” on the sign-in screen,
          and check your spam folder for the email.
        </li>
        <li>
          Want to leave? Archive or delete your account on the Account screen.
        </li>
      </ul>
    </InfoPage>
  );
}
