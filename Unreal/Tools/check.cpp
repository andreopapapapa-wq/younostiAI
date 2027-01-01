#include "../Source/Yunosti/StreetData.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <vector>
int main(){
    std::ifstream input("Content/Street/Yunosti.bin",std::ios::binary);
    std::vector<uint8_t> bytes((std::istreambuf_iterator<char>(input)),{});
    int count=0;
    auto read=[&](StreetData::Group g,const uint8_t*){count+=g.count/3;};
    assert(StreetData::Read(bytes.data(),bytes.size(),read));
    std::cout<<count<<" triangles\n";
    assert(count>600000);
    assert(!StreetData::Read(bytes.data(),bytes.size()-1,read));
    bytes[0]=0;
    assert(!StreetData::Read(bytes.data(),bytes.size(),read));
}
