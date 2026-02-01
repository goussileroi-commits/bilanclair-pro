import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '@/components/ui/button';

const meta = {
  title: 'UI/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'],
    },
    size: {
      control: 'select',
      options: ['default', 'sm', 'lg', 'icon'],
    },
    disabled: {
      control: 'boolean',
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: 'Bouton',
  },
};

export const Primary: Story = {
  args: {
    children: 'Bouton Primaire',
    variant: 'default',
  },
};

export const Secondary: Story = {
  args: {
    children: 'Bouton Secondaire',
    variant: 'secondary',
  },
};

export const Destructive: Story = {
  args: {
    children: 'Bouton Destructif',
    variant: 'destructive',
  },
};

export const Outline: Story = {
  args: {
    children: 'Bouton Outline',
    variant: 'outline',
  },
};

export const Ghost: Story = {
  args: {
    children: 'Bouton Ghost',
    variant: 'ghost',
  },
};

export const Disabled: Story = {
  args: {
    children: 'Bouton Désactivé',
    disabled: true,
  },
};

export const Large: Story = {
  args: {
    children: 'Grand Bouton',
    size: 'lg',
  },
};

export const Small: Story = {
  args: {
    children: 'Petit',
    size: 'sm',
  },
};

export const Icon: Story = {
  args: {
    size: 'icon',
    children: '🚀',
  },
};
