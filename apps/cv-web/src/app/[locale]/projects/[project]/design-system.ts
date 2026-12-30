import type { ProjectPageTexts, ProjectPageTranslator } from './project-pages.ts';

export function designSystemTexts(t: ProjectPageTranslator): ProjectPageTexts {
  return {
    map: {
      pieces: [
        { id: 'seeds', icon: 'palette', name: t('designSystem.pieces.seeds') },
        { id: 'steps', icon: 'sliders-horizontal', name: t('designSystem.pieces.steps') },
        { id: 'terrazzo', icon: 'layers', name: 'Terrazzo' },
        { id: 'phone', icon: 'smartphone', name: 'React Native' },
        { id: 'baseUi', icon: 'toolbox', name: 'Base UI' },
        { id: 'components', icon: 'layout-dashboard', name: t('designSystem.pieces.components') },
        { id: 'stories', icon: 'circle-play', name: t('designSystem.pieces.stories') },
        { id: 'chromium', icon: 'globe', name: 'Chromium' },
        { id: 'packages', icon: 'package', name: t('designSystem.pieces.packages') },
        { id: 'products', icon: 'app-window', name: t('designSystem.pieces.products') },
        { id: 'shape', icon: 'pencil', name: t('designSystem.pieces.shape') },
        { id: 'command', icon: 'terminal', name: t('designSystem.pieces.command') },
        { id: 'files', icon: 'copy', name: t('designSystem.pieces.files') },
      ],
      places: [
        {
          id: 'tokens',
          name: t('designSystem.places.tokens'),
          pieces: ['seeds', 'steps', 'terrazzo'],
        },
        { id: 'logo', name: t('designSystem.places.logo'), pieces: ['shape', 'command', 'files'] },
        { id: 'web', name: t('designSystem.places.web'), pieces: ['components', 'stories'] },
        { id: 'phone', name: t('designSystem.places.phone'), pieces: ['phone'] },
        { id: 'open', name: t('designSystem.places.open'), pieces: ['baseUi'] },
        { id: 'github', name: 'GitHub', pieces: ['chromium'] },
        { id: 'npm', name: 'npm', pieces: ['packages'] },
        { id: 'product', name: t('designSystem.places.product'), pieces: ['products'] },
      ],
      rows: [
        'seeds steps terrazzo . . phone',
        'baseUi . components stories chromium packages',
        'shape command files . products .',
      ],
      flows: [
        {
          id: 'colour',
          label: t('designSystem.colour.label'),
          title: t('designSystem.colour.title'),
          text: t('designSystem.colour.text'),
          steps: [
            { piece: 'seeds', text: t('designSystem.colour.steps.seeds') },
            { piece: 'steps', text: t('designSystem.colour.steps.steps') },
            { piece: 'terrazzo', text: t('designSystem.colour.steps.terrazzo') },
            { piece: 'components', text: t('designSystem.colour.steps.components') },
            { piece: 'phone', after: ['terrazzo'], text: t('designSystem.colour.steps.phone') },
          ],
          note: { icon: 'info', text: t('designSystem.colour.note') },
        },
        {
          id: 'component',
          label: t('designSystem.component.label'),
          title: t('designSystem.component.title'),
          text: t('designSystem.component.text'),
          steps: [
            { piece: 'baseUi', text: t('designSystem.component.steps.baseUi') },
            { piece: 'components', text: t('designSystem.component.steps.components') },
            { piece: 'stories', text: t('designSystem.component.steps.stories') },
            { piece: 'chromium', text: t('designSystem.component.steps.chromium') },
            { piece: 'packages', text: t('designSystem.component.steps.packages') },
            { piece: 'products', text: t('designSystem.component.steps.products') },
          ],
          note: { icon: 'layers', text: t('designSystem.component.note') },
        },
        {
          id: 'logo',
          label: t('designSystem.logo.label'),
          title: t('designSystem.logo.title'),
          text: t('designSystem.logo.text'),
          steps: [
            { piece: 'shape', text: t('designSystem.logo.steps.shape') },
            { piece: 'steps', after: [], text: t('designSystem.logo.steps.steps') },
            {
              piece: 'command',
              after: ['shape', 'steps'],
              text: t('designSystem.logo.steps.command'),
            },
            { piece: 'files', text: t('designSystem.logo.steps.files') },
          ],
          note: { icon: 'list-checks', text: t('designSystem.logo.note') },
        },
      ],
    },
    choices: [
      {
        id: 'tokens',
        name: t('designSystem.choices.tokens.name'),
        does: t('designSystem.choices.tokens.does'),
        why: t('designSystem.choices.tokens.why'),
      },
      {
        id: 'terrazzo',
        name: 'Terrazzo',
        does: t('designSystem.choices.terrazzo.does'),
        why: t('designSystem.choices.terrazzo.why'),
      },
      {
        id: 'baseUi',
        name: 'Base UI',
        does: t('designSystem.choices.baseUi.does'),
        why: t('designSystem.choices.baseUi.why'),
      },
      {
        id: 'css',
        name: t('designSystem.choices.css.name'),
        does: t('designSystem.choices.css.does'),
        why: t('designSystem.choices.css.why'),
      },
      {
        id: 'lucide',
        name: 'Lucide',
        does: t('designSystem.choices.lucide.does'),
        why: t('designSystem.choices.lucide.why'),
      },
      {
        id: 'storybook',
        name: 'Storybook',
        does: t('designSystem.choices.storybook.does'),
        why: t('designSystem.choices.storybook.why'),
      },
      {
        id: 'vitest',
        name: t('designSystem.choices.vitest.name'),
        does: t('designSystem.choices.vitest.does'),
        why: t('designSystem.choices.vitest.why'),
      },
      {
        id: 'axe',
        name: 'axe',
        does: t('designSystem.choices.axe.does'),
        why: t('designSystem.choices.axe.why'),
      },
      {
        id: 'reactNative',
        name: t('designSystem.choices.reactNative.name'),
        does: t('designSystem.choices.reactNative.does'),
        why: t('designSystem.choices.reactNative.why'),
      },
      {
        id: 'npm',
        name: 'npm',
        does: t('designSystem.choices.npm.does'),
        why: t('designSystem.choices.npm.why'),
      },
      {
        id: 'sharp',
        name: 'sharp',
        does: t('designSystem.choices.sharp.does'),
        why: t('designSystem.choices.sharp.why'),
      },
    ],
  };
}
