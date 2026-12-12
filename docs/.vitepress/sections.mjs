// The pages of the sidebar, in order. This file
// imports nothing, so the docs scripts may read it without loading the VitePress config and its plugins.
export const docsSections = [
    {
        name: 'Getting Started',
        canonicalPath: '/introduction',
        items: [
            { text: 'Introduction', link: '/introduction' },
            { text: 'Installation', link: '/installation' },
            { text: 'Upgrade Guide', link: '/upgrade-guide' },
            { text: 'Laravel PHP, Rust, and Go', link: '/laravel-php-rust-and-go' },
        ],
    },
    {
        name: 'The Basics',
        canonicalPath: '/searching',
        items: [
            { text: 'Searching', link: '/searching' },
            { text: 'Columns and Relationships', link: '/columns-and-relationships' },
            { text: 'Results', link: '/results' },
        ],
    },
    {
        name: 'Digging Deeper',
        canonicalPath: '/how-it-works',
        items: [
            { text: 'How It Works', link: '/how-it-works' },
            { text: 'Community', link: '/community' },
        ],
    },
]
