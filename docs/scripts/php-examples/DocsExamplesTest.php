<?php

// Runs every Laravel PHP example of the documentation against the SQLite database of seed.sql, records what each
// one returned in results.json, and checks the Laravel PHP behavior that the pages describe. check-php-examples.mjs
// copies this file, DocsModels.php, and seed.sql into a copy of the PHP package's tests.

namespace ProtoneMedia\LaravelCrossEloquentSearch\Tests;

use DocsExamples\Post;
use DocsExamples\Video;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use ProtoneMedia\LaravelCrossEloquentSearch\Search;

require_once __DIR__.'/DocsModels.php';

class DocsExamplesTest extends TestCase
{
    protected function initDatabase($prefix = '')
    {
        $this->app['config']->set('database.default', 'sqlite');
        $this->app['config']->set('database.connections.sqlite', ['driver' => 'sqlite', 'database' => ':memory:', 'prefix' => '']);

        DB::unprepared(file_get_contents(__DIR__.'/seed.sql'));
    }

    public static function examples(): array
    {
        $examples = json_decode(file_get_contents(__DIR__.'/docs-examples.json'), true);

        return collect($examples)->mapWithKeys(fn ($example) => ["{$example['page']}:{$example['line']}" => [$example]])->all();
    }

    #[Test]
    #[DataProvider('examples')]
    public function the_example_runs(array $example): void
    {
        $code = $example['code'];

        if ($example['directive'] === 'lint') {
            $this->assertSame(0, $this->lint($code), 'The example has a syntax error.');

            return;
        }

        $imports = [
            'DocsExamples\Blog', 'DocsExamples\Comment', 'DocsExamples\Page', 'DocsExamples\Post',
            'DocsExamples\Section', 'DocsExamples\User', 'DocsExamples\Video',
            'ProtoneMedia\LaravelCrossEloquentSearch\Search',
        ];
        $uses = collect($imports)
            ->reject(fn ($class) => str_contains($code, "use {$class};"))
            ->map(fn ($class) => "use {$class};")
            ->implode("\n");

        // The variables that the examples assume: the authenticated user, an optional filter, and earlier results.
        $user = \DocsExamples\User::first();
        $minimumViews = 2500;
        $results = Search::add(Post::class, 'title')->add(Video::class, 'title')->search('howto');

        // The debugging example dumps the query log; keep it out of the test output.
        \Symfony\Component\VarDumper\VarDumper::setHandler(fn () => null);

        ob_start();

        try {
            $value = eval("{$uses}\n{$this->capturing($code)}");
        } finally {
            ob_end_clean();
        }

        $this->record("{$example['page']}:{$example['line']}", $this->describe($value));
        $this->addToAssertionCount(1);
    }

    /** The code, returning the value of its last statement, or of the variable that statement assigns. */
    private function capturing(string $code): string
    {
        $statements = [''];
        $depth = 0;

        foreach (token_get_all("<?php {$code}") as $token) {
            if (is_array($token) && $token[0] === T_OPEN_TAG) {
                continue;
            }

            $text = is_array($token) ? $token[1] : $token;
            $statements[array_key_last($statements)] .= $text;

            if (in_array($text, ['(', '[', '{'], true) || (is_array($token) && in_array($token[0], [T_CURLY_OPEN, T_DOLLAR_OPEN_CURLY_BRACES], true))) {
                $depth++;
            } elseif (in_array($text, [')', ']', '}'], true)) {
                $depth--;
            } elseif ($text === ';' && $depth === 0) {
                $statements[] = '';
            }
        }

        $statements = array_values(array_filter($statements, fn ($statement) => trim($statement) !== ''));
        $last = trim(preg_replace('/^(\s*\/\/[^\n]*\n)*/', '', array_pop($statements)));
        $before = implode('', $statements);

        if (preg_match('/^\$(\w+)\s*=/', $last, $matches)) {
            return "{$before}\n{$last}\nreturn \${$matches[1]};";
        }

        if (preg_match('/^try\b/', $last)) {
            return "{$before}\n{$last}\nreturn \$results;";
        }

        if (preg_match('/^(foreach|echo|dump|class|use)\b/', $last) || ! str_ends_with($last, ';')) {
            return "{$before}\n{$last}\nreturn null;";
        }

        return "{$before}\nreturn {$last}";
    }

    /** What an example returned, in the words that the Laravel Rust runner uses. */
    private function describe(mixed $value): string
    {
        $labels = fn ($models) => collect($models)
            ->map(fn ($model) => $model instanceof Model ? class_basename($model).'#'.$model->getKey() : json_encode($model))
            ->implode(',');

        return match (true) {
            $value === null => 'none',
            $value instanceof LengthAwarePaginator => "page of {$value->total()}: {$labels($value->items())}",
            $value instanceof Paginator => "page: {$labels($value->items())}",
            $value instanceof Collection && $value->isNotEmpty() && $value->every(fn ($item) => is_string($item)) => 'terms: '.$value->implode(','),
            $value instanceof Collection => "results: {$labels($value)}",
            is_int($value) => "count: {$value}",
            default => json_encode($value),
        };
    }

    private function record(string $where, string $description): void
    {
        $file = __DIR__.'/results.json';
        $results = file_exists($file) ? json_decode(file_get_contents($file), true) : [];
        $results[$where] = $description;
        ksort($results);
        file_put_contents($file, json_encode($results, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    }

    private function lint(string $code): int
    {
        $file = tempnam(sys_get_temp_dir(), 'docs-example');
        file_put_contents($file, "<?php\n{$code}\n");
        exec('php -l '.escapeshellarg($file).' 2>&1', $output, $status);
        unlink($file);

        return $status;
    }

    // The Laravel PHP behavior that the pages describe, beyond running the examples.

    #[Test]
    public function wildcards_in_terms_stay_wildcards(): void
    {
        Video::create(['title' => '1000 tips']);

        $this->assertCount(1, Search::add(Video::class, 'title')->search('100%'));
    }

    #[Test]
    public function both_wildcards_off_matches_the_end_of_a_value(): void
    {
        $results = Search::add(Video::class, 'title')->beginWithWildcard()->endWithWildcard(false)->search('sur');

        $this->assertSame(['macos big sur'], $results->pluck('title')->all());
    }

    #[Test]
    public function an_exact_match_that_ignores_case(): void
    {
        $titles = Search::add(Post::class, 'title')->exactMatch()->ignoreCase()->search('laravel')->pluck('title')->sort()->values()->all();

        $this->assertSame(['LARAVEL', 'Laravel', 'laravel'], $titles);
    }

    #[Test]
    public function relevance_puts_the_ipad_sentence_first(): void
    {
        $results = Search::add(Post::class, 'title')->beginWithWildcard()->orderByRelevance()->search('Apple iPad');

        $this->assertStringStartsWith('Apple unveils new iPad', $results->first()->title);
    }

    #[Test]
    public function a_search_without_models_fails(): void
    {
        $this->expectException(\Error::class);
        $this->expectExceptionMessage('Call to a member function toBase() on null');

        Search::new()->search('howto');
    }

    #[Test]
    public function a_model_without_columns_isnt_filtered(): void
    {
        $this->assertCount(Post::count(), Search::add(Post::class)->search('laravel'));
    }

    #[Test]
    public function the_parser_keeps_phrases_together(): void
    {
        $this->assertSame(['bass guitar', 'drums'], Search::parseTerms('"bass guitar" drums')->all());
        $this->assertSame(['drums', 'guitar'], Search::parseTerms('drums guitar')->all());
    }

    #[Test]
    public function the_model_identifier_output(): void
    {
        Post::query()->delete();
        Video::query()->delete();
        $this->travelTo('2026-11-03 09:00:00');
        Post::create(['user_id' => 1, 'title' => 'foo']);
        $this->travelTo('2026-11-03 09:01:00');
        Video::create(['title' => 'foo']);

        $page = Search::add(Post::class, 'title')->add(Video::class, 'title')->includeModelType()->paginate()->search('foo');

        $this->assertInstanceOf(LengthAwarePaginator::class, $page);
        $this->assertSame(['Post', 'Video'], collect($page->items())->pluck('type')->all());
        $this->assertSame('2026-11-03T09:00:00.000000Z', $page->items()[0]->toArray()['created_at']);
        $this->assertSame('type', array_key_last($page->items()[0]->toArray()));
    }
}
