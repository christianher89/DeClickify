import logo from "@/assets/logo.svg";
import "./App.css";

export default function App() {

    return (
        <>
            <img src={logo} className="logo" alt="Clickbait Detector Logo"/>
            <h2>Clickbait Detector</h2>
            <div className="card">
                Detecting Clickbait...
            </div>
        </>
    );
}
