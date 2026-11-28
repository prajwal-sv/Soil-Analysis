import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import SiteLayout from './components/SiteLayout';
import DatasetPage from './pages/DatasetPage';
import HomePage from './pages/HomePage';
import MethodPage from './pages/MethodPage';
import ModelPage from './pages/ModelPage';
import NotFoundPage from './pages/NotFoundPage';

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="dataset" element={<DatasetPage />} />
          <Route path="model" element={<ModelPage />} />
          <Route path="method" element={<MethodPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
