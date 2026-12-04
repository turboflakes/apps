import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './app/store';
import App from './App';
import reportWebVitals from './reportWebVitals';
import 'animate.css';
import '@fontsource/inter/400';
import '@fontsource/inter/400-italic';
import '@fontsource/inter/500';
import '@fontsource/inter/600';
import '@fontsource/inter/700';
import './index.css';
import './util';
import AppWithProviders from './AppWithProviders';


const container = document.getElementById('root');
const root = createRoot(container);

root.render(
  <React.Fragment>
    <Provider store={store}>
      <AppWithProviders />
    </Provider>
  </React.Fragment>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
