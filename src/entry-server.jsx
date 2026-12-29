import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App.jsx'
export { ROUTES, seoFor } from './data/seo.js'
export const render = (url) => renderToString(<StaticRouter location={url}><App /></StaticRouter>)
