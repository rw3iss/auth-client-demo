export function NotFoundPage() {
    return (
        <div style={{ padding: 'var(--space-12) 0', textAlign: 'center' }}>
            <h1>Not found</h1>
            <p style={{ color: 'var(--color-text-muted)' }}>
                No demo at this URL. <a href="/">Back to the catalog →</a>
            </p>
        </div>
    );
}
