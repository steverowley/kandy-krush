import { render } from "preact";
import { App } from "./App";
import "./fonts/fonts.css";
import { keepOffline } from "./online/app";
import "./styles.css";

render(<App />, document.getElementById("app")!);
keepOffline();
