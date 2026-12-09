function ListGood({ disabled = false }) {
    return (
        <button type="submit" id="ListGood" disabled={disabled}>
            {disabled ? "Uploading..." : "List"}
        </button>
    );
}

export default ListGood;
