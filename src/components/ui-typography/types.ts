import { SxProps, Theme } from '@mui/material';

interface BaseTypographyProps {
  sx?: SxProps<Theme>;
  variant?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'button';
  children: React.ReactNode;
  id?: string;
  role?: React.AriaRole;
  ref?: React.Ref<HTMLElement> | undefined;
  tabIndex?: number | undefined;
}

interface LabelTypographyProps {
  component: 'label';
  htmlFor: string;
}

interface NonLabelTypographyProps {
  component?:
    'section' | 'p' | 'div' | 'span' | 'a' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | undefined;
  htmlFor?: never;
}

export type UITypographyProps = BaseTypographyProps &
  (LabelTypographyProps | NonLabelTypographyProps);
