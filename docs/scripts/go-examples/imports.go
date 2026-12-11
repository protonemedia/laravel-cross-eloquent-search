package docs

// The docs' examples import these packages, which go mod tidy can't see in _extracted.
import (
	_ "github.com/protonemedia/laravel-go-cross-model-search"
	_ "go.laravel.com/db"
	_ "go.laravel.com/pagination"
	_ "go.laravel.com/web"
)
