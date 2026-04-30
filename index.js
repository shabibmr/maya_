import { LogBox } from 'react-native';
import { registerRootComponent } from 'expo';
import App from './App';

// Suppress Metro connection warnings in production builds
LogBox.ignoreLogs([
  'Cannot connect to Metro',
  'Sending `onAnimatedValueUpdate`',
]);

registerRootComponent(App);
