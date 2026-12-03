import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessiblePressable } from '../src/components/AccessiblePressable';

describe('AccessiblePressable', () => {
  it('renders its label and exposes button semantics', () => {
    render(<AccessiblePressable accessibilityLabel="Abrir perfil"><Text>Perfil</Text></AccessiblePressable>);
    expect(screen.getByText('Perfil')).toBeTruthy();
    expect(screen.getByLabelText('Abrir perfil')).toBeTruthy();
  });
  it('fires the press callback', () => {
    const onPress = jest.fn();
    render(<AccessiblePressable accessibilityLabel="Abrir perfil" onPress={onPress}><Text>Perfil</Text></AccessiblePressable>);
    fireEvent.press(screen.getByLabelText('Abrir perfil'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('does not fire the callback when disabled', () => {
    const onPress = jest.fn();
    render(<AccessiblePressable accessibilityLabel="Desabilitado" disabled onPress={onPress}><Text>Desabilitado</Text></AccessiblePressable>);
    fireEvent.press(screen.getByLabelText('Desabilitado'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
