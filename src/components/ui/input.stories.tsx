import type { Meta, StoryObj } from '@storybook/react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const meta = {
  title: 'UI/Input',
  component: Input,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'number', 'date', 'search'],
    },
    disabled: {
      control: 'boolean',
    },
    placeholder: {
      control: 'text',
    },
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    placeholder: 'Entrez du texte...',
  },
};

export const WithLabel: Story = {
  render: () => (
    <div className="w-full max-w-sm space-y-2">
      <Label htmlFor="email">Email</Label>
      <Input id="email" type="email" placeholder="exemple@email.com" />
    </div>
  ),
};

export const TextInput: Story = {
  args: {
    type: 'text',
    placeholder: 'Nom du produit...',
  },
};

export const EmailInput: Story = {
  args: {
    type: 'email',
    placeholder: 'adresse@email.com',
  },
};

export const PasswordInput: Story = {
  args: {
    type: 'password',
    placeholder: 'Mot de passe',
  },
};

export const NumberInput: Story = {
  args: {
    type: 'number',
    placeholder: '0.00',
  },
};

export const DateInput: Story = {
  args: {
    type: 'date',
  },
};

export const Disabled: Story = {
  args: {
    placeholder: 'Input désactivé',
    disabled: true,
  },
};

export const WithError: Story = {
  render: () => (
    <div className="w-full max-w-sm space-y-2">
      <Label htmlFor="product" className="text-red-500">
        Nom du produit *
      </Label>
      <Input 
        id="product" 
        placeholder="Entrez le nom..." 
        className="border-red-500 focus:border-red-500"
      />
      <p className="text-sm text-red-500">Ce champ est requis</p>
    </div>
  ),
};
