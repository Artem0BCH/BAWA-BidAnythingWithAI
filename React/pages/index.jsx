import Footer from "../components/footer.jsx";
import Header from "../components/header.jsx";

import { useEffect, useRef } from "react";

function Index() {
    const promisesRef = useRef(null);
    useEffect(() => {
        const element = promisesRef.current;
        if (!element) return;

        let lastTime = 0;

        function copyStyles(source, target) {
            const styles = window.getComputedStyle(source);

            for (let i = 0; i < styles.length; i++) {
                const property = styles[i];

                if (!property.startsWith("animation")) {
                    target.style.setProperty(
                        property,
                        styles.getPropertyValue(property),
                    );
                }
            }

            for (let i = 0; i < source.children.length; i++) {
                copyStyles(source.children[i], target.children[i]);
            }
        }
        // handles the scrolling
        function handleScroll() {
            if (performance.now() - lastTime < 45) return;
            const rect = element.getBoundingClientRect();
            const ghost = element.cloneNode(true);

            copyStyles(element, ghost);
            ghost.classList.add("scroll-trail-ghost");
            ghost.style.top = `${rect.top}px`;
            ghost.style.left = "0";
            ghost.style.width = "100vw";
            document.body.appendChild(ghost);

            ghost.addEventListener("animationend", () => ghost.remove(), {
                once: true,
            });
            lastTime = performance.now();
            document.querySelectorAll(".scroll-trail-ghost").forEach((copy) => {
                if (
                    Math.abs(copy.getBoundingClientRect().top - rect.top) > 64
                ) {
                    copy.remove();
                }
            });
        }
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", handleScroll);
            document.querySelectorAll(".scroll-trail-ghost").forEach((copy) => {
                copy.remove();
            });
        };
    }, []);
    return (
        <main className="landing-page">
            <Header />

            <section className="landing-intro">
                <h1>Bid on Anything With AI</h1>

                <h3>Worlds best AI integrated fullstack system</h3>

                <h3>
                    Already have an account? Log in or create one using the
                    buttons above.
                </h3>
            </section>

            <section className="landing-promises">
                <div className="landing-promises-content" ref={promisesRef}>
                    <h2>Experience something magical</h2>

                    <h3>With BAWA</h3>
                </div>
            </section>

            <section className="landing-why-us">
                <h2>Why us?</h2>

                <p>
                    We are a fresh company managed by fresh talent, we always
                    wish to improve and give our customers what they have always
                    dreamed of -- a platform where you can spend on anything you
                    wish for, and for things you need -- all in <b>One</b>{" "}
                    place.
                </p>
            </section>

            <Footer />
        </main>
    );
}

export default Index;
