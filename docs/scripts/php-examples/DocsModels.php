<?php

// The models that the documentation's Laravel PHP examples assume, mirroring rust-examples/prelude.rs. Their
// tables and rows come from examples/seed.sql.
// check-php-examples.mjs copies this file into a copy of the PHP package's tests.

namespace DocsExamples;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class User extends Model
{
    protected $casts = ['admin' => 'boolean', 'email_verified_at' => 'datetime'];

    public function isVerified(): bool
    {
        return $this->email_verified_at !== null;
    }

    public function isAdmin(): bool
    {
        return (bool) $this->admin;
    }
}

class Post extends Model
{
    use SoftDeletes;

    protected $casts = ['published_at' => 'datetime'];

    public function scopePublished(Builder $query): void
    {
        $query->whereNotNull('published_at');
    }

    public function comments()
    {
        return $this->hasMany(Comment::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}

class Comment extends Model
{
    use SoftDeletes;
}

class Video extends Model
{
    protected $casts = ['released_at' => 'datetime'];

    public function posts()
    {
        return $this->hasMany(Post::class);
    }

    public function likes()
    {
        return $this->hasMany(Like::class);
    }
}

class Like extends Model {}

class Blog extends Model {}

class Page extends Model
{
    public function posts()
    {
        return $this->hasMany(Post::class);
    }

    public function sections()
    {
        return $this->hasMany(Section::class);
    }
}

class Section extends Model {}
