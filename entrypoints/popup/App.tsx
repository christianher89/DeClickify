import logo from "@/assets/logo.svg";
import "./App.css";

export default function App() {
    return (
        <>
            <img src={logo} className="logo" alt="DeClickify Logo"/>
            <h2>DeClickify</h2>
            Hover over headlines on supported news sites to see a clickbait analysis.
        </>
    );
}
