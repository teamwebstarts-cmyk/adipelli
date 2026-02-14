import { registerRootComponent } from 'expo';
import { ErrorBoundary } from './components/ErrorBoundary';

import App from './App';

// Wrap App with ErrorBoundary to prevent crashes during reload
const AppWithErrorBoundary = () => (
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(AppWithErrorBoundary);

