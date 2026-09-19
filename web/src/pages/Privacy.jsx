import PageShell from '../components/PageShell.jsx'

export default function Privacy() {
  return (
    <PageShell wide>
      <h1>Privacy</h1>
      <p className="lead">
        MyanChat (Handsome) is a small hobby project. Here is, plainly, what it does with your data.
      </p>

      <div className="legal">
        <h2>What we store</h2>
        <ul>
          <li>Your <strong>username</strong> and when you created the account.</li>
          <li>Your <strong>password</strong>, only as a salted hash (scrypt). We can&apos;t read it, and we never store or ask for an email address.</li>
          <li>Every <strong>message</strong> you send, with the time and the room it was sent to.</li>
        </ul>

        <h2>Guests</h2>
        <ul>
          <li>You can chat as a <strong>guest</strong> without an account. We store the name you pick and your messages, marked as guest, just like anyone else&apos;s.</li>
          <li>Guest names are <strong>not verified</strong>. A guest can&apos;t use a registered user&apos;s name, but nothing stops two different people from using the same guest name at different times.</li>
          <li>A guest session lives in your browser for up to a week. Log out (&quot;Leave&quot;) to remove it sooner.</li>
        </ul>

        <h2>Who can see your messages</h2>
        <ul>
          <li>Rooms are <strong>public</strong>: anyone with an account, or a guest name, can join any room and read its recent history.</li>
          <li>Messages are <strong>not end-to-end encrypted</strong>. The person running the server can read them. Please don&apos;t share passwords, financial details or other secrets in chat.</li>
        </ul>

        <h2>How long we keep it</h2>
        <ul>
          <li>Messages and accounts are kept until the server owner removes them. There is currently no way to delete a message or an account yourself.</li>
        </ul>

        <h2>On your device</h2>
        <ul>
          <li>Your sign-in (or guest) token and your preferences (dark mode, sound) are saved in your browser&apos;s local storage. There are no tracking cookies and no analytics.</li>
          <li>Log out from your profile page to remove the token from this browser.</li>
        </ul>

        <h2>In transit</h2>
        <ul>
          <li>When the site is served over HTTPS, your connection (including the live chat) is encrypted between your browser and the server.</li>
        </ul>
      </div>
    </PageShell>
  )
}
