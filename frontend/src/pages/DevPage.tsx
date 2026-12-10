import { useState, type ReactNode } from 'react';
import Container from '../components/layout/Container';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import Select from '../components/ui/Select';
import { brand, colors, prices } from '../config';
import { API_URL } from '../content/api';
import { useContent } from '../content/context';
import { demoStudent } from '../data';
import { formatPrice } from '../lib/format';

/** Internal design-system showcase (English only on purpose — it is a developer page). */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">{title}</h2>
      {children}
    </section>
  );
}

export default function DevPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [region, setRegion] = useState('');
  const { source, questions, diagnosticQuestions, tutors, groups, packages } = useContent();

  return (
    <Container className="space-y-12 py-10">
      <header>
        <Badge tone="brand">/dev</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{brand.name} design system</h1>
        <p className="mt-2 text-slate-600">All reusable components in one place.</p>
      </header>

      <Section title="Colors (src/config.ts)">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {Object.entries(colors).map(([name, hex]) => (
            <div key={name} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="h-14" style={{ background: hex }} />
              <div className="p-2 text-xs">
                <div className="font-semibold">{name}</div>
                <div className="text-slate-500">{hex}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <div className="space-y-2">
          <p className="text-4xl font-extrabold text-slate-900">ЖРТ 220+ · ОРТ</p>
          <p className="text-2xl font-bold text-slate-900">Заголовок / Аталыш</p>
          <p className="text-base text-slate-700">
            Кыргыз тилиндеги текст: өңүт, үйрөнүү, ңңң. Русский текст: щёлк, ъыэ.
          </p>
          <p className="text-sm text-slate-500">
            Secondary text · {formatPrice(prices.group.standard)}
          </p>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button to="/">As link</Button>
        </div>
        <Button fullWidth>Full width</Button>
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap gap-2">
          <Badge tone="brand">Brand</Badge>
          <Badge>Neutral</Badge>
          <Badge tone="success">Success</Badge>
          <Badge tone="warning">Warning</Badge>
          <Badge tone="danger">Danger</Badge>
        </div>
      </Section>

      <Section title="Cards">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <h3 className="font-bold text-slate-900">Default card</h3>
            <p className="mt-1 text-sm text-slate-600">Rounded, white, subtle border and shadow.</p>
          </Card>
          <Card highlight>
            <Badge tone="brand">Popular</Badge>
            <h3 className="mt-2 font-bold text-slate-900">Highlighted card</h3>
            <p className="mt-1 text-sm text-slate-600">Used for the recommended package.</p>
          </Card>
        </div>
      </Section>

      <Section title="Progress bar">
        <div className="space-y-4">
          <ProgressBar value={7} max={15} label="Question 7 of 15" showValue />
          <ProgressBar value={142} max={170} size="sm" label="Target score" />
        </div>
      </Section>

      <Section title="Inputs & selects">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" placeholder="Aigerim" hint="As in your passport" />
          <Input label="Phone" placeholder="+996 ..." error="Enter a valid phone number" />
          <Select
            label="Region"
            placeholder="Choose…"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            options={[
              { value: 'bishkek', label: 'Bishkek' },
              { value: 'osh', label: 'Osh' },
              { value: 'naryn', label: 'Naryn' },
            ]}
          />
        </div>
      </Section>

      <Section title="Content">
        <p className="text-sm text-slate-600">
          Source:{' '}
          <Badge tone={source === 'server' ? 'success' : 'neutral'}>
            {source === 'server' ? `server (${API_URL})` : 'demo data (src/data)'}
          </Badge>
          {source === 'demo' && API_URL && (
            <span className="ml-2 text-amber-700">
              Server at {API_URL} did not answer: see the browser console.
            </span>
          )}
        </p>
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <Card>
            <div className="text-2xl font-bold">{questions.length}</div>
            <div className="text-slate-600">
              questions · {diagnosticQuestions.length} in the diagnostic
            </div>
          </Card>
          <Card>
            <div className="text-2xl font-bold">{tutors.length}</div>
            <div className="text-slate-600">
              tutors · ORT {tutors.map((t) => t.ortScore).join(', ')}
            </div>
          </Card>
          <Card>
            <div className="text-2xl font-bold">{groups.length}</div>
            <div className="text-slate-600">
              groups · seats left {groups.map((g) => g.seatsLeft).join(', ')}
            </div>
          </Card>
          <Card>
            <div className="text-2xl font-bold">{packages.length}</div>
            <div className="text-slate-600">
              packages · {packages.map((p) => formatPrice(p.price)).join(' / ')}
            </div>
          </Card>
          <Card className="sm:col-span-2">
            <div className="text-2xl font-bold">{demoStudent.name}</div>
            <div className="text-slate-600">
              demo student · results {demoStudent.results.map((r) => r.score).join(' → ')}
            </div>
          </Card>
        </div>
      </Section>

      <Section title="Modal">
        <Button variant="secondary" onClick={() => setModalOpen(true)}>
          Open modal
        </Button>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Finish the test?"
          footer={
            <>
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setModalOpen(false)}>Finish</Button>
            </>
          }
        >
          You have 2 unanswered questions. Escape closes; Tab stays inside the dialog.
        </Modal>
      </Section>
    </Container>
  );
}
