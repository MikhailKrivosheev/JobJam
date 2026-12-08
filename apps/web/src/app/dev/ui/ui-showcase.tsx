'use client';

import {
  Bookmark,
  Briefcase,
  ExternalLink,
  SquareKanban,
  Ellipsis,
  Pause,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Table2,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';
import { ConfirmDialog } from '@/shared/ui/alert-dialog';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { CompanyLogo } from '@/shared/ui/company-logo';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { DisabledFeature } from '@/shared/ui/disabled-feature';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { FormField } from '@/shared/ui/form-field';
import { IconButton } from '@/shared/ui/icon-button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Logo } from '@/shared/ui/logo';
import { PageHeader } from '@/shared/ui/page-header';
import { Progress } from '@/shared/ui/progress';
import { SearchInput } from '@/shared/ui/search-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet';
import { Skeleton } from '@/shared/ui/skeleton';
import { Slider } from '@/shared/ui/slider';
import { StatCard } from '@/shared/ui/stat-card';
import { StatusDot } from '@/shared/ui/status-dot';
import { Switch } from '@/shared/ui/switch';
import { ChipsInput } from '@/shared/ui/chips-input';
import { RadioCard, RadioCards } from '@/shared/ui/radio-cards';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/toaster';
import { Tooltip } from '@/shared/ui/tooltip';
import { ChartsShowcase } from './charts-showcase';

const COLOR_TOKENS = [
  'background',
  'sidebar',
  'surface',
  'surface-raised',
  'surface-hover',
  'border',
  'border-subtle',
  'foreground',
  'muted',
  'subtle',
  'primary',
  'primary-text',
  'secondary',
  'warning',
  'danger',
  'info',
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
] as const;

const TYPE_SCALE = [
  ['text-3xl font-semibold', '28 / 36'],
  ['text-2xl font-semibold', '24 / 32'],
  ['text-xl font-semibold', '20 / 28'],
  ['text-lg font-medium', '16 / 24'],
  ['text-base', '14 / 20'],
  ['text-sm', '13 / 18'],
  ['text-xs', '12 / 16'],
] as const;

// Sample rows for the table demo; brand names are data, not UI copy.
const TABLE_ROWS = [
  { company: 'Stripe', position: 'Senior Frontend Developer', status: 'success', match: 0.92 },
  { company: 'Linear', position: 'Full Stack Engineer', status: 'info', match: 0.88 },
  { company: 'Vercel', position: 'React Developer', status: 'warning', match: 0.78 },
] as const;

const SKILLS = ['React', 'TypeScript', 'Next.js', 'Tailwind'] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

export function UiShowcase() {
  const t = useTranslations('devUi');
  const s = useTranslations('devUi.sample');
  const tCommon = useTranslations('common');
  const tMode = useTranslations('autoApply.mode');
  const format = useFormatter();
  const [minScore, setMinScore] = useState([75]);
  const [skills, setSkills] = useState<string[]>(['React', 'TypeScript']);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmOpenerRef = useRef<HTMLButtonElement>(null);
  const badgeStatus = { success: s('success'), info: s('info'), warning: s('warning') };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
      <PageHeader title={t('title')} subtitle={t('subtitle')} actions={<Logo name="JobJam" />} />

      <Section title={t('sections.colors')}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {COLOR_TOKENS.map((token) => (
            <div key={token} className="flex flex-col gap-1.5">
              <span
                className="h-10 rounded-control border border-border"
                style={{ backgroundColor: `var(--${token})` }}
              />
              <code className="truncate text-xs text-muted">{token}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t('sections.typography')}>
        <Card>
          <CardContent className="flex flex-col gap-2">
            {TYPE_SCALE.map(([classes, size]) => (
              <div key={size} className="flex items-baseline gap-4">
                <code className="w-16 shrink-0 text-xs text-subtle">{size}</code>
                <p className={`truncate ${classes}`}>{s('text')}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </Section>

      <Section title={t('sections.buttons')}>
        <Row>
          <Button>{s('primary')}</Button>
          <Button variant="secondary">{s('secondary')}</Button>
          <Button variant="outline">{s('outline')}</Button>
          <Button variant="ghost">{s('ghost')}</Button>
          <Button variant="destructive">
            <Trash2 aria-hidden />
            {s('destructive')}
          </Button>
        </Row>
        <Row>
          <Button size="sm">{s('small')}</Button>
          <Button size="sm" variant="outline">
            <Plus aria-hidden />
            {s('small')}
          </Button>
          <Button loading>{s('loading')}</Button>
          <Button disabled>{s('disabled')}</Button>
          <IconButton label={s('bookmark')}>
            <Bookmark aria-hidden />
          </IconButton>
          <IconButton label={s('openOriginal')} variant="outline" size="sm">
            <ExternalLink aria-hidden />
          </IconButton>
          <DisabledFeature>
            {(props) => (
              <Button {...props}>
                <Sparkles aria-hidden />
                {s('generateLetter')}
              </Button>
            )}
          </DisabledFeature>
          <DisabledFeature>
            {(props) => (
              <Button variant="outline" {...props}>
                <Send aria-hidden />
                {s('apply')}
              </Button>
            )}
          </DisabledFeature>
        </Row>
      </Section>

      <Section title={t('sections.inputs')}>
        <div className="grid gap-4 md:grid-cols-2">
          <SearchInput aria-label={s('searchLabel')} placeholder={s('search')} />
          <FormField label={s('format')}>
            {(control) => (
              <Select defaultValue="remote">
                <SelectTrigger {...control}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="remote">{s('remote')}</SelectItem>
                  <SelectItem value="hybrid">{s('hybrid')}</SelectItem>
                  <SelectItem value="office">{s('office')}</SelectItem>
                </SelectContent>
              </Select>
            )}
          </FormField>
          <FormField label={s('position')}>
            {(control) => <Input {...control} placeholder={s('positionPlaceholder')} />}
          </FormField>
          <FormField label={s('salary')} error={s('salaryError')}>
            {(control) => <Input {...control} defaultValue="3000$" />}
          </FormField>
          <FormField label={s('notes')} className="md:col-span-2">
            {(control) => <Textarea {...control} rows={3} />}
          </FormField>
        </div>
      </Section>

      <Section title={t('sections.selection')}>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Checkbox id="cb-remote" defaultChecked />
              <Label htmlFor="cb-remote">{s('remoteOnly')}</Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="cb-mixed" checked="indeterminate" />
              <Label htmlFor="cb-mixed">{s('mixed')}</Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="cb-salary" disabled />
              <Label htmlFor="cb-salary">{s('withSalary')}</Label>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="sw-auto">{s('autoApply')}</Label>
              <Switch id="sw-auto" defaultChecked />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="sw-notify">{s('notifications')}</Label>
              <Switch id="sw-notify" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="sw-off">{s('disabled')}</Label>
              <Switch id="sw-off" disabled />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-base">
              <span>{s('minScore')}</span>
              <span className="font-medium tabular-nums">
                {format.number((minScore[0] ?? 0) / 100, { style: 'percent' })}
              </span>
            </div>
            <Slider value={minScore} onValueChange={setMinScore} thumbLabels={[s('minScore')]} />
            <div className="flex justify-between text-xs text-subtle">
              <span>{format.number(0, { style: 'percent' })}</span>
              <span>{format.number(1, { style: 'percent' })}</span>
            </div>
          </div>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <FormField label={s('skills')} hint={tCommon('listHint')}>
            {(control) => (
              <ChipsInput {...control} value={skills} onChange={setSkills} placeholder="Vue" />
            )}
          </FormField>
          <RadioCards defaultValue="assisted" aria-label={tMode('title')}>
            {(['manual', 'assisted'] as const).map((mode) => (
              <RadioCard
                key={mode}
                value={mode}
                title={tMode(`${mode}.title`)}
                description={tMode(`${mode}.description`)}
              />
            ))}
          </RadioCards>
          <div className="flex items-center justify-between gap-3 self-start">
            <Label htmlFor="sw-large">{s('autoApply')}</Label>
            <Switch id="sw-large" size="lg" defaultChecked />
          </div>
        </div>
      </Section>

      <Section title={t('sections.tabs')}>
        <div className="flex flex-col gap-4">
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">{s('allVacancies')}</TabsTrigger>
              <TabsTrigger value="saved">{s('saved')}</TabsTrigger>
              <TabsTrigger value="ignored">{s('ignored')}</TabsTrigger>
            </TabsList>
            <TabsContent value="all" />
            <TabsContent value="saved" />
            <TabsContent value="ignored" />
          </Tabs>
          <Tabs defaultValue="board">
            <TabsList variant="segmented">
              <TabsTrigger value="board">
                <SquareKanban aria-hidden />
                {s('board')}
              </TabsTrigger>
              <TabsTrigger value="table">
                <Table2 aria-hidden />
                {s('table')}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="board" />
            <TabsContent value="table" />
          </Tabs>
        </div>
      </Section>

      <Section title={t('sections.badges')}>
        <Row>
          <Badge>{s('neutral')}</Badge>
          <Badge variant="primary">{s('primaryBadge')}</Badge>
          <Badge variant="success">{badgeStatus.success}</Badge>
          <Badge variant="warning">{badgeStatus.warning}</Badge>
          <Badge variant="danger">{s('danger')}</Badge>
          <Badge variant="info">{badgeStatus.info}</Badge>
        </Row>
        <Row>
          {SKILLS.map((skill) => (
            <Badge key={skill} variant="tag">
              {skill}
            </Badge>
          ))}
        </Row>
        <Row>
          <span className="inline-flex items-center gap-2 rounded-control border border-border px-3 py-1.5 text-sm">
            <StatusDot tone="success" pulse />
            {s('agentActive')}
          </span>
          <span className="inline-flex items-center gap-2 rounded-control border border-border px-3 py-1.5 text-sm">
            <StatusDot tone="warning" />
            {s('agentPaused')}
          </span>
        </Row>
      </Section>

      <Section title={t('sections.cards')}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={s('found')}
            value={format.number(1248)}
            icon={Briefcase}
            delta={format.number(0.18, { style: 'percent', signDisplay: 'always' })}
            hint={s('vsLastWeek')}
          />
          <StatCard
            label={s('relevant')}
            value={format.number(412)}
            icon={Target}
            delta={format.number(0.12, { style: 'percent', signDisplay: 'always' })}
            hint={s('vsLastWeek')}
          />
          <StatCard
            label={s('applied')}
            value={format.number(128)}
            icon={Send}
            delta={format.number(0.08, { style: 'percent', signDisplay: 'always' })}
            hint={s('vsLastWeek')}
          />
          <StatCard
            label={s('interviews')}
            value={format.number(12)}
            icon={Users}
            delta={format.number(-0.05, { style: 'percent', signDisplay: 'always' })}
            deltaTone="negative"
            hint={s('vsLastWeek')}
          />
        </div>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{s('recent')}</CardTitle>
              <CardDescription>{s('recentDescription')}</CardDescription>
            </div>
            <CardAction>
              <Button variant="secondary" size="sm">
                {s('viewAll')}
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Progress value={73} max={150} aria-label={s('progress', { used: 73, total: 150 })} />
            <p className="mt-2 text-xs text-muted">{s('progress', { used: 73, total: 150 })}</p>
          </CardContent>
        </Card>
      </Section>

      <Section title={t('sections.table')}>
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{s('company')}</TableHead>
                <TableHead>{s('position')}</TableHead>
                <TableHead>{s('status')}</TableHead>
                <TableHead className="text-right">{s('match')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {TABLE_ROWS.map((row) => (
                <TableRow key={row.company}>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <CompanyLogo name={row.company} size="sm" />
                      {row.company}
                    </span>
                  </TableCell>
                  <TableCell>{row.position}</TableCell>
                  <TableCell>
                    <Badge variant={row.status}>{badgeStatus[row.status]}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium text-success tabular-nums">
                    {format.number(row.match, { style: 'percent' })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </Section>

      <Section title={t('sections.overlays')}>
        <Row>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">{s('openDialog')}</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{s('dialogTitle')}</DialogTitle>
                <DialogDescription>{s('dialogDescription')}</DialogDescription>
              </DialogHeader>
              <FormField label={s('position')}>
                {(control) => <Input {...control} placeholder={s('positionPlaceholder')} />}
              </FormField>
              <DialogFooter>
                <Button>{s('primary')}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button
            ref={confirmOpenerRef}
            variant="outline"
            onClick={() => {
              setConfirmOpen(true);
            }}
          >
            {s('openConfirm')}
          </Button>
          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title={s('confirmTitle')}
            description={s('confirmDescription')}
            confirmLabel={s('destructive')}
            destructive
            returnFocusTo={() => confirmOpenerRef.current}
            onConfirm={() => {
              setConfirmOpen(false);
            }}
          />
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">{s('openSheet')}</Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>{s('sheetTitle')}</SheetTitle>
                <SheetDescription>{s('sheetDescription')}</SheetDescription>
              </SheetHeader>
              <SheetBody>
                <p className="text-base text-muted">{s('sheetBody')}</p>
              </SheetBody>
              <SheetFooter>
                <DisabledFeature>
                  {(props) => (
                    <Button variant="outline" {...props}>
                      {s('generateLetter')}
                    </Button>
                  )}
                </DisabledFeature>
                <DisabledFeature>
                  {(props) => <Button {...props}>{s('apply')}</Button>}
                </DisabledFeature>
              </SheetFooter>
            </SheetContent>
          </Sheet>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Ellipsis aria-hidden />
                {s('menu')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem>
                <Pencil aria-hidden />
                {s('menuEdit')}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Pause aria-hidden />
                {s('menuPause')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">
                <Trash2 aria-hidden />
                {s('menuDelete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip content={s('tooltipText')}>
            <Button variant="ghost">{s('tooltip')}</Button>
          </Tooltip>
          <Button
            variant="secondary"
            onClick={() => {
              toast.success(s('toastSuccessText'));
            }}
          >
            {s('toastSuccess')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              toast.error(s('toastErrorText'));
            }}
          >
            {s('toastError')}
          </Button>
        </Row>
      </Section>

      <Section title={t('sections.feedback')}>
        <div className="grid gap-3 lg:grid-cols-3">
          <Card>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-20" />
            </CardContent>
          </Card>
          <Card>
            <EmptyState
              icon={Briefcase}
              title={s('emptyTitle')}
              description={s('emptyDescription')}
              action={
                <Button size="sm">
                  <Plus aria-hidden />
                  {s('emptyAction')}
                </Button>
              }
            />
          </Card>
          <Card>
            <ErrorState
              onRetry={() => {
                toast.error(s('toastErrorText'));
              }}
            />
          </Card>
        </div>
      </Section>

      <Section title={t('sections.charts')}>
        <ChartsShowcase />
      </Section>

      <Section title={t('sections.avatars')}>
        <Row>
          <Avatar name="Анна Петрова" size="sm" />
          <Avatar name="JobJam User" />
          <Avatar name={null} email="user@jobjam.com" size="lg" />
          <CompanyLogo name="Stripe" />
          <CompanyLogo name="Linear" />
          <CompanyLogo name="Datadog" />
          <CompanyLogo name="Notion" size="lg" />
          <CompanyLogo name="Broken" src="/missing-logo.png" size="lg" />
        </Row>
      </Section>
    </div>
  );
}
