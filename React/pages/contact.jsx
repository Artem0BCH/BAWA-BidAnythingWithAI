// React components (Custom stuff we made)
import Footer from "../components/footer.jsx";
import Header from "../components/header.jsx";

// React Imports (Stuff we didn't make)

function ContactPage() {
    return (
        <>
            <main>
                <Header />
                <section id="firstsection">
                    <div>
                        <h1>Contact us</h1>
                        <div>
                            <div id="contactList">
                                <h2>Emails</h2>
                                <div className="listInfo" id="emailList">
                                    <a href="mailto:BAWABusiness@gmail.com">
                                        Business Email
                                    </a>
                                    <a href="mailto:BAWASupport@gmail.com">
                                        Support Email
                                    </a>
                                    <a href="mailto:BAWALegal@gmail.com">
                                        Legal Email
                                    </a>
                                </div>
                                <h2>Phonenumbers</h2>
                                <div className="listInfo" id="phoneList">
                                    <a href="tel:358401234567">
                                        Business Phonenumber
                                    </a>
                                    <a href="tel:358401234568">
                                        Support Phonenumber
                                    </a>
                                    <a href="tel:358401234569">
                                        Legal Phonenumber
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
                <Footer />
            </main>
        </>
    );
}
export default ContactPage;
