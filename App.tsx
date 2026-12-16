import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TaskManagerScreen } from './src/screens/TaskManagerScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <TaskManagerScreen />
    </SafeAreaProvider>
  );
}
