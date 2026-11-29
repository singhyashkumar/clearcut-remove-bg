/**
 * Dedicated entry for the transparent-background landing page.
 *
 * Mounts the shared editor (src/editor-core.ts) on the static page markup and
 * loads exactly two stylesheets' worth of styling: the shared editor component
 * styles and this page's layout. It intentionally does not import the homepage
 * landing bundle, membership, authentication, payment or account-security
 * modules, and it never downloads an AI model on its own — the model and
 * inference runtime load lazily inside the editor when the visitor starts a
 * first processing run.
 */
import './editor.css';
import './transparent.css';
import {initEditor} from './editor-core.ts';

initEditor();
