import { useState } from 'react';
import Core from '../../lib/core.js';
import { DEMO_ACCOUNTS } from '../../lib/ui.js';
import { useSession } from '../../context/SessionContext.jsx';
import { useToast } from '../../context/UiContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import Button from '../../components/ui/Button.jsx';
import AuthShell from '../../components/layout/AuthShell.jsx';
import { FormError, Input } from '../../components/ui/Fields.jsx';

export default function Login() {
  const { login } = useSession();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { onSubmit, error, busy } = useForm(async (fd) => {
    // FR-2: the role in the returned session decides which screens open.
    const s = await Core.login(fd.get('email'), fd.get('password'));
    login(s);
    toast(`Welcome, ${s.name}`, 'good');
  });

  return (
    <AuthShell
      kicker="welcome back"
      title="Log in to your visits"
      aside={
        <div>
          <h2 className="font-display text-2xl font-bold">Demo accounts</h2>
          <p className="mt-1 text-base">
            Every account uses the password <code className="font-mono text-sm text-gold">{Core.DEMO_PW}</code>. Pick one to fill the form.
          </p>
          <ul className="mt-3 grid gap-1.5">
            {DEMO_ACCOUNTS.map(([label, mail]) => (
              <li key={mail}>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(mail);
                    setPassword(Core.DEMO_PW);
                  }}
                  className="flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-between gap-2 bg-surface/5 px-3 text-left text-cream transition-colors duration-200 hover:bg-surface/15"
                >
                  <span className="font-semibold">{label}</span>
                  <span className="text-sm text-[#cfc6ba]">{mail}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <Input id="email" type="email" label="Email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input id="password" type="password" label="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <FormError>{error}</FormError>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="submit" variant="primary" disabled={busy}>
            Log in
          </Button>
          <Button variant="ghost" href="#forgot">
            Forgot password
          </Button>
        </div>
      </form>
      <p className="mt-6 text-lg">
        New patient? <a href="#signup" className="text-accent underline">Create an account</a>
      </p>
    </AuthShell>
  );
}
