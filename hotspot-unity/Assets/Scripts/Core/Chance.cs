using System.Collections.Generic;

namespace HotSpot.Core
{
public static class Chance
{
	public static int Roll(Rand r, int n) => (int)(r() * n);
	public static List<T> Shuffled<T>(IEnumerable<T> from, Rand r) { List<T> a = new List<T>(from); for (int i = a.Count - 1; i > 0; i--) { int k = Roll(r, i + 1); T t = a[i]; a[i] = a[k]; a[k] = t; } return a; }
}
}
