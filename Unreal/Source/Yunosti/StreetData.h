#pragma once
#include <cstdint>
#include <cstring>
namespace StreetData {
struct Vertex { int32_t x,y,z; float u,v; uint8_t r,g,b,a; };
struct Group { int32_t cell,material; uint32_t count; };
static_assert(sizeof(Vertex)==24 && sizeof(Group)==12);
template<class Consumer>
bool Read(const uint8_t* data, size_t size, Consumer consume)
{
    if(size<8 || std::memcmp(data,"YUN1",4)) return false;
    uint32_t groups;
    std::memcpy(&groups,data+4,4);
    if(groups==0 || groups>4096) return false;
    data+=8; size-=8;
    while(groups--){
        if(size<sizeof(Group)) return false;
        Group g;
        std::memcpy(&g,data,sizeof(g));
        data+=sizeof(g); size-=sizeof(g);
        if(g.material<0 || g.material>28 || !g.count || g.count%3 || g.count>size/sizeof(Vertex)) return false;
        consume(g,data);
        data+=sizeof(Vertex)*g.count; size-=sizeof(Vertex)*g.count;
    }
    return size==0;
}
}
