// React Imports (Stuff we didn't make)
import { Link } from "react-router-dom";

function Footer() {
    return (
        <footer className="footer">
            <h3>Information about BAWA</h3>

            <nav>
                <Link to="/">Frontpage</Link>
                <Link to="/contact">Contact</Link>
                <a href="mailto:BAWABusiness@gmail.com">Email Us</a>
            </nav>

            <h3>Terms and Privacy</h3>

            <nav>
                <Link to="/legal">Terms of Use</Link>
                <Link to="/legal">Privacy</Link>
                <Link to="/legal">Cookies</Link>
            </nav>

            <h3>Guides and Help</h3>
            <nav>
                <Link to="/help">Guides</Link>
                <Link to="/help">Useful resources</Link>
            </nav>
        </footer>
    );
}

export default Footer;
