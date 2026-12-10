// React Imports (Stuff we didn't make)
import { useState } from "react";

// React components (Custom stuff we made)
import { useAuth } from "../src/authcontext.jsx";

function ShowUsers() {
    const [users, setUsers] = useState([]); // consting so it holds data and something like .map() won't die
    const [error, setError] = useState(""); // consting error so it holds error and doesn't allow empty errors
    const [loading, setLoading] = useState(false); // consting so we know if it's loading or not. False basically means stopped loading (no specific reason)
    const { token } = useAuth();

    async function getUsers() {
        // making getUsers function because we wanna get the users because that's the thing we are trying to get
        try {
            setLoading(true);
            setError("");

            // this requests from the dataserver and sends the login token
            const response = await fetch("/BAWAdb/users", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                // if response opposite of ok (not ok, basically something went wrong)
                throw new Error(`Server returned ${response.status}`);
            } // Give error status if response ain't ok

            const data = await response.json();

            setUsers(data);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <label htmlFor="showUsersButton">
                Pulls users from Database
            </label>

            <button
                id="showUsersButton"
                type="button"
                onClick={getUsers}
                disabled={loading}
            >
                Get Users
            </button>

            {loading && (
                <p>
                    Loading Users, this can take a moment...
                </p>
            )}

            {error && <p>{error}</p>}

            {!loading && !error && users.length > 0 && (
                <ul>
                    {users.map((user) => (
                        <li key={user.user_id}>
                            {user.username}
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}

export default ShowUsers;