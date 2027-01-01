using System; using System.Collections.Generic; using System.IO; using System.Linq; using System.Security.Cryptography; using HotSpot.Game; using UnityEngine;
/** One fingerprint per part of the world: corners, normals, colors, triangles */
static class Shape
{
	public static string Of(Mesh h) { using MemoryStream m = new MemoryStream(); using BinaryWriter w = new BinaryWriter(m); foreach (Vector3 v in h.V.Concat(h.N)) { w.Write(v.x); w.Write(v.y); w.Write(v.z); } foreach (Color32 c in h.C) { w.Write(c.r); w.Write(c.g); w.Write(c.b); w.Write(c.a); } foreach (var x in h.T.OrderBy(x => x.Key)) foreach (int i in x.Value) w.Write(i); w.Flush(); return Convert.ToHexString(SHA256.HashData(m.ToArray())).Substring(0, 16); }
	public static SortedDictionary<string, string> World() { SortedDictionary<string, string> o = new SortedDictionary<string, string>(); foreach (GameObject g in UnityEngine.World.All) if (g.Active && g.GetComponent<MeshFilter>() is MeshFilter f) o[g.name] = Of(f.sharedMesh); return o; }
}
