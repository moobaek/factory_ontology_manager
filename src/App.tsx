import React from 'react';
import { SimpleFactoryManager } from '@/components/SimpleFactoryManager';
import { Toaster } from '@/components/ui/toaster';

function App() {
  return (
    <div className="App">
      <SimpleFactoryManager />
      <Toaster />
    </div>
  );
}

export default App;